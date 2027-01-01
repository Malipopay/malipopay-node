// The guides' own webhook examples, run on real messages. An order counts as
// paid only when the status says so and the amount covers it.
import { readFileSync } from "node:fs";
import http, { createServer, type RequestListener } from "node:http";
import { join } from "node:path";
import type { AddressInfo } from "node:net";
import { format } from "node:util";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as malipopay from "../../src/index";

const root = join(__dirname, "../..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const SECRET = "whsec_your_secret";
const [paid] = read("test/fixtures/webhooks.jsonl").split("\n");

const blocks = (file: string) => [...read(file).matchAll(/```typescript\n([\s\S]*?)```/g)].map(([, code]) => code);
const guide = blocks("docs/webhooks.md");
// The check the guide prints once and its examples use.
const check = guide.find((code) => code.includes("function paidInFull("));
const examples = [
  ...blocks("README.md").filter((code) => /constructEvent\(|webhookMiddleware\(/.test(code)).map((code, i) => [`README.md ${i + 1}`, code]),
  ...guide.filter((code) => /constructEvent\(|webhookMiddleware\(/.test(code)).map((code, i) => [`docs/webhooks.md ${i + 1}`, code]),
  ["examples/webhook-handler.ts", read("examples/webhook-handler.ts")],
] as [string, string][];
const acting = examples.filter(([, code]) => code.includes('case "payment.confirmed"'));

/** Runs an example on one message. Gives the answer and what it said or stored. */
async function run(code: string, body: string, signature = malipopay.Webhooks.sign(body, SECRET)) {
  const said: string[] = [];
  const say = (...words: unknown[]) => said.push(format(...words));
  let listener: RequestListener | undefined;
  const listening = { listen: () => undefined };
  const express = () => ({
    ...listening,
    post: (_path: string, middleware: Function, handler: Function) => {
      listener = (req, res) => {
        (res as unknown as Record<string, unknown>).json = (data: unknown) => res.end(JSON.stringify(data));
        middleware(req, res, () => handler(req, res));
      };
    },
  });
  const modules: Record<string, unknown> = {
    malipopay,
    express,
    "node:http": { ...http, createServer: (handler: RequestListener) => ((listener = handler), listening) },
  };
  const source = `${code.includes("function paidInFull(") ? "" : check ?? ""}\n${code}`.replace("whsec_your_webhook_secret", SECRET);
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const start = async (rawBody: string, req: unknown) =>
    new Function("require", "exports", "process", "console", "orderTotal", "db", "rawBody", "req", `return (async () => {${outputText}})()`)(
      (name: string) => modules[name],
      {},
      { env: { MALIPOPAY_API_KEY: "k", MALIPOPAY_WEBHOOK_SECRET: SECRET } },
      { log: say, error: say },
      async (reference: unknown) => (reference === "ORDER-1001" ? 45000 : undefined), // the merchant's own records
      { orders: { update: async (_reference: unknown, { status }: { status: string }) => say(`order is ${status}`) } },
      rawBody,
      req
    );

  if (!/createServer\(|express\(\)/.test(code)) {
    // The README's first example is the inside of a handler.
    const status = await start(body, { headers: { "x-malipopay-signature": signature } }).then(() => 200, () => 400);
    return { status, said: said.join("\n") };
  }
  await start("", {});
  const server = createServer(listener);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const { status } = await fetch(`http://127.0.0.1:${port}/webhooks/malipopay`, {
    method: "POST",
    body,
    headers: { "X-Malipopay-Signature": signature },
  });
  await new Promise((resolve) => setTimeout(resolve, 5)); // what it does after the answer
  server.close();
  return { status, said: said.join("\n") };
}

const changed = (fields: object) => JSON.stringify({ ...JSON.parse(paid), ...fields });

describe("the guides' webhook examples", () => {
  it("were found", () => {
    expect(examples.length).toBe(5);
    expect(acting.length).toBe(3);
    expect(check).toBeDefined();
  });

  it.each(examples)("%s runs on a real message and refuses a changed one", async (_name, code) => {
    expect(await run(code, paid)).toMatchObject({ status: 200, said: expect.stringContaining("ML00001") });
    const signature = malipopay.Webhooks.sign(paid, SECRET);
    expect((await run(code, paid.replace("45000", "99000"), signature)).status).toBeGreaterThanOrEqual(400);
  });

  it.each(acting)("%s takes a whole payment as paid", async (_name, code) => {
    for (const fields of [{}, { status: "PAID" }, { amount: 50000 }]) {
      const { said } = await run(code, changed(fields));
      expect(said).toContain("Paid in full: ML00001");
      expect(said).not.toContain("Not paid in full");
    }
  });

  it.each(acting)("%s does not take anything less as paid", async (_name, code) => {
    for (const fields of [
      { status: "PARTIAL", amount: 20000 },
      { status: "PARTIAL" },
      { amount: 44999 },
      { customerReference: null },
      { customerReference: "ORDER-9999" },
    ]) {
      const { said } = await run(code, changed(fields));
      expect(said).toContain("Not paid in full: ML00001");
      expect(said).not.toContain("Paid in full");
      expect(said).not.toContain("order is paid");
    }
  });
});
