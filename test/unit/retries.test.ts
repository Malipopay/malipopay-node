import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ApiError, ConnectionError, Malipopay, RateLimitError } from "../../src/index";

/**
 * These tests count what reaches a real local server, because that is what a
 * payer feels: each extra request can be another payment prompt.
 */
type Answer = number | "never" | "hang-up";

let server: Server;
let baseUrl: string;
let answer: Answer;
let seen: string[];

beforeEach(async () => {
  seen = [];
  server = createServer((req, res) => {
    seen.push(`${req.method} ${req.url}`);
    req.resume();
    if (answer === "never") return;
    if (answer === "hang-up") {
      req.socket.destroy();
      return;
    }
    res.statusCode = answer;
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify({ success: false, code: answer, message: "stub" }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(() => {
  server.closeAllConnections();
  server.close();
});

const client = (options: { retries?: number } = {}) =>
  new Malipopay("test-key", { baseUrl, timeout: 200, ...options });

const params = { description: "Order 1", amount: 1000, phoneNumber: "255700000000" };

const failure = (call: Promise<unknown>): Promise<Error> =>
  call.then(
    () => {
      throw new Error("the call was expected to fail");
    },
    (err: Error) => err
  );

// Everything that creates, sends or changes something. Two are not POSTs:
// createLinkV2 is a PUT that makes a payment, and retry is a GET that sends
// the payer a new prompt.
const sendsOnce: Array<[string, (c: Malipopay) => Promise<unknown>]> = [
  ["payments.initiate", (c) => c.payments.initiate({ ...params } as never)],
  ["payments.collect", (c) => c.payments.collect(params)],
  ["payments.disburse", (c) => c.payments.disburse(params)],
  ["payments.payNow", (c) => c.payments.payNow({} as never)],
  ["payments.approve", (c) => c.payments.approve({} as never)],
  ["payments.confirmApproval", (c) => c.payments.confirmApproval({} as never)],
  ["payments.createLink", (c) => c.payments.createLink(params as never)],
  ["payments.createLinkV2", (c) => c.payments.createLinkV2(params as never)],
  ["payments.retry", (c) => c.payments.retry("MPP-1")],
  ["invoices.recordPayment", (c) => c.invoices.recordPayment({} as never)],
  ["sms.send", (c) => c.sms.send({} as never)],
];

describe("automatic retries", () => {
  describe.each(sendsOnce)("%s is sent once", (_name, call) => {
    it.each<Answer>([500, 502, 503, 429, "never", "hang-up"])("on %s", async (what) => {
      answer = what;
      await failure(call(client()));
      expect(seen).toHaveLength(1);
    });
  });

  it.each<Answer>([502, 429, "never"])(
    "a read is still repeated twice on %s",
    async (what) => {
      answer = what;
      await failure(client().payments.list());
      expect(seen).toHaveLength(3);
    },
    10_000
  );

  it("looking a payment up is still repeated", async () => {
    answer = 502;
    await failure(client().payments.verify("MPP-1"));
    expect(seen).toHaveLength(3);
  }, 10_000);
});

// Our own guides once advised retries: 2, 3 and 4 for payments.
describe("the merchant's retries setting", () => {
  describe.each(sendsOnce)("does not make %s repeat", (_name, call) => {
    it.each<Answer>([502, 429, "never", "hang-up"])("on %s", async (what) => {
      answer = what;
      await failure(call(client({ retries: 3 })));
      expect(seen).toHaveLength(1);
    });
  });

  it("retries: 1 repeats a read once", async () => {
    answer = 502;
    await failure(client({ retries: 1 }).payments.list());
    expect(seen).toHaveLength(2);
  });

  it("retries: 0 repeats nothing", async () => {
    answer = 502;
    await failure(client({ retries: 0 }).payments.list());
    await failure(client({ retries: 0 }).payments.collect(params));
    expect(seen).toHaveLength(2);
  });
});

describe("the error after a payment call that got no answer", () => {
  it.each<Answer>(["never", "hang-up"])(
    "says the payment may exist and to check before sending again (%s)",
    async (what) => {
      answer = what;
      const err = await failure(client().payments.collect(params));
      expect(err).toBeInstanceOf(ConnectionError);
      expect(err.message).toMatch(/payment may exist/i);
      expect(err.message).toMatch(/check its status by reference/i);
    }
  );

  it("still says it timed out, and after how long", async () => {
    answer = "never";
    const err = await failure(client().payments.collect(params));
    expect(err.message).toMatch(/^Request timed out after 200ms/);
  });

  it("does not speak of a payment when an SMS got no answer", async () => {
    answer = "never";
    const err = await failure(client().sms.send({} as never));
    expect(err.message).toMatch(/may have been carried out/i);
    expect(err.message).not.toMatch(/payment/i);
  });

  it("does not warn on a read, which changes nothing", async () => {
    answer = "never";
    const err = await failure(client({ retries: 0 }).payments.list());
    expect(err.message).toBe("Request timed out after 200ms");
  });

  it("keeps the error types for answers that did arrive", async () => {
    answer = 502;
    expect(await failure(client().payments.collect(params))).toBeInstanceOf(ApiError);
    answer = 429;
    expect(await failure(client().payments.collect(params))).toBeInstanceOf(RateLimitError);
  });
});
