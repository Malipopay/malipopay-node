import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { Webhooks, webhookMiddleware, type WebhookEvent } from "../../src/index";

// One body per line, exactly as the server builds it, with made-up values.
const bodies = readFileSync(join(__dirname, "../fixtures/webhooks.jsonl"), "utf8").trim().split("\n");
const SECRET = "whsec_made_up";
const webhooks = new Webhooks(SECRET);
const named = bodies.map((body) => [JSON.parse(body).event as string, body] as const);

describe("the messages Malipopay sends", () => {
  it("covers the six payment and payout events", () => {
    expect(named.map(([name]) => name)).toEqual([
      "payment.confirmed",
      "payment.failed",
      "payment.refunded",
      "payout.approved",
      "payout.confirmed",
      "payout.failed",
    ]);
  });

  it.each(named)("%s arrives whole, with its name in event", (name, body) => {
    const event: WebhookEvent = webhooks.constructEvent(body, Webhooks.sign(body, SECRET));
    expect(event.event).toBe(name);
    expect(event).toEqual(JSON.parse(body));
    expect(event).not.toHaveProperty("data");
  });

  it("gives a typed payment", () => {
    const event = webhooks.constructEvent(bodies[0], Webhooks.sign(bodies[0], SECRET));
    const fields: [string, string, number, string, number, string | undefined] = [
      event.reference, event.status, event.amount, event.type, event.code, event.customer?.phoneNumber,
    ];
    expect(fields).toEqual(["ML00001", "SUCCESSFUL", 45000, "CHARGE", 91000, "255700000001"]);
  });

  it.each(named)("%s is refused when the body was changed", (_name, body) => {
    const signature = Webhooks.sign(body, SECRET);
    const changed = body.replace(/"amount":\d+/, '"amount":9999999');
    expect(changed).not.toBe(body);
    expect(webhooks.verify(changed, signature)).toBe(false);
    expect(() => webhooks.constructEvent(changed, signature)).toThrow("verification failed");
  });

  it.each(named)("%s is refused with a wrong secret", (_name, body) => {
    expect(() => webhooks.constructEvent(body, Webhooks.sign(body, "whsec_other"))).toThrow("verification failed");
  });

  it("an event this version does not know still reaches your code", () => {
    const body = bodies[0].replace("payment.confirmed", "payment.invented_later");
    const event = webhooks.constructEvent(body, Webhooks.sign(body, SECRET));
    expect(event.event).toBe("payment.invented_later");
    expect(event.reference).toBe("ML00001");
  });
});

describe("webhookMiddleware", () => {
  let server: Server;
  afterEach(() => server.close());

  const post = async (body: string, parsedFirst: boolean) => {
    let seen: WebhookEvent | undefined;
    const middleware = webhookMiddleware({ secret: SECRET });
    server = createServer(async (req, res) => {
      if (parsedFirst) {
        // What express.raw() leaves behind: the stream read, the bytes on body.
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);
        (req as { body?: unknown }).body = Buffer.concat(chunks);
      }
      await middleware(req, res, () => {
        seen = (req as { malipopayEvent?: WebhookEvent }).malipopayEvent;
        res.end("ok");
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const res = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}`, {
      method: "POST",
      body,
      headers: { "X-Malipopay-Signature": Webhooks.sign(body, SECRET) },
      signal: AbortSignal.timeout(1000),
    });
    return { status: res.status, seen };
  };

  it("hands over the event", async () => {
    expect(await post(bodies[0], false)).toMatchObject({ status: 200, seen: { event: "payment.confirmed" } });
  });

  it("works after express.raw(), as our README shows it", async () => {
    expect(await post(bodies[0], true)).toMatchObject({ status: 200, seen: { event: "payment.confirmed" } });
  });
});
