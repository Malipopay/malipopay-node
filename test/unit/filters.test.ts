import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Malipopay } from "../../src/index";

let sent: URL[];
let waits: number[];

beforeEach(() => {
  sent = [];
  waits = [];
  vi.stubGlobal("fetch", async (url: string) => {
    sent.push(new URL(url));
    return new Response(JSON.stringify({ success: true, data: {} }), { status: 200 });
  });
  const setTimer = globalThis.setTimeout;
  vi.stubGlobal("setTimeout", (fn: () => void, ms: number) => {
    waits.push(ms);
    return setTimer(fn, ms);
  });
});

afterEach(() => vi.unstubAllGlobals());

const client = new Malipopay("test-key");
const query = () => Object.fromEntries(sent[0].searchParams);

describe("date filters use the names the server reads", () => {
  const lists: Array<[string, (p: Record<string, string>) => Promise<unknown>]> = [
    ["payments.list", (p) => client.payments.list(p)],
    ["payments.search", (p) => client.payments.search(p)],
    ["customers.list", (p) => client.customers.list(p)],
    ["customers.search", (p) => client.customers.search(p)],
    ["transactions.paginate", (p) => client.transactions.paginate(p)],
  ];

  it.each(lists)("%s: dateFrom and dateTo", async (_name, call) => {
    await call({ dateFrom: "2027-01-01", dateTo: "2027-01-31" });
    expect(query()).toEqual({ dateFrom: "2027-01-01", dateTo: "2027-01-31" });
  });

  it.each(lists)("%s: the old from and to still work", async (_name, call) => {
    const mine = { from: "2027-01-01", to: "2027-01-31", status: "PAID" };
    await call(mine);
    expect(query()).toEqual({ dateFrom: "2027-01-01", dateTo: "2027-01-31", status: "PAID" });
    expect(mine).toEqual({ from: "2027-01-01", to: "2027-01-31", status: "PAID" });
  });

  it("the new name wins when both are given", async () => {
    await client.payments.list({ from: "2026-01-01", dateFrom: "2027-01-01" });
    expect(query()).toEqual({ dateFrom: "2027-01-01" });
  });

  it("from and to of an SMS list are phone numbers, and stay as they are", async () => {
    await client.sms.list({ from: "MYSHOP", to: "255700000000" });
    expect(query()).toEqual({ from: "MYSHOP", to: "255700000000" });
  });
});

describe("page 2 is page 2", () => {
  it.each<[string, (p: { page: number; limit?: number }) => Promise<unknown>]>([
    ["payments.list", (p) => client.payments.list(p)],
    ["payments.search", (p) => client.payments.search(p)],
    ["customers.list", (p) => client.customers.list(p)],
    ["customers.search", (p) => client.customers.search(p)],
    ["invoices.list", (p) => client.invoices.list(p)],
    ["products.list", (p) => client.products.list(p)],
    ["transactions.search", (p) => client.transactions.search({ query: "x", ...p })],
    ["sms.list", (p) => client.sms.list(p)],
    ["sms.search", (p) => client.sms.search(p)],
  ])("%s starts where the page starts", async (_name, call) => {
    await call({ page: 3, limit: 25 });
    await call({ page: 2 });
    await call({ page: 1, limit: 25 });
    expect(sent.map((url) => url.searchParams.get("skip"))).toEqual(["50", "10", null]);
  });

  it("transactions.paginate reads the page itself", async () => {
    await client.transactions.paginate({ page: 3, limit: 25 });
    expect(query()).toEqual({ page: "3", limit: "25" });
  });

  it("your own skip is left alone", async () => {
    await client.payments.list({ page: 3, skip: 7 } as never);
    expect(query()).toMatchObject({ page: "3", skip: "7" });
  });
});

it("tariffs sends what the server asks for", async () => {
  await client.transactions.tariffs({ amount: 1000, provider: "Vodacom", category: "C2B", network: "on" });
  expect(query()).toEqual({ amount: "1000", provider: "Vodacom", category: "C2B", network: "on" });
});

describe("how long a call waits", () => {
  const params = { description: "Order 1", amount: 1000, phoneNumber: "255700000000" };

  it("a read waits 30 seconds", async () => {
    await client.payments.verify("ML00001");
    expect(waits).toEqual([30_000]);
  });

  it.each<[string, (c: Malipopay) => Promise<unknown>]>([
    ["payments.collect", (c) => c.payments.collect(params)],
    ["payments.retry", (c) => c.payments.retry("ML00001")],
    ["payments.createLinkV2", (c) => c.payments.createLinkV2(params)],
    ["sms.send", (c) => c.sms.send({ sender: "MYSHOP", phoneNumber: "255700000000", message: "Hello" })],
  ])("%s waits 65 seconds, past the server's own 60", async (_name, call) => {
    await call(client);
    expect(waits).toEqual([65_000]);
  });

  it("your own timeout applies to both", async () => {
    const mine = new Malipopay("test-key", { timeout: 9_000 });
    await mine.payments.verify("ML00001");
    await mine.payments.collect(params);
    expect(waits).toEqual([9_000, 9_000]);
  });
});
