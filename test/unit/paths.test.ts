import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// What the server answers on: /api/v<number>/<one of these>. Anything else is a
// 404. Taken from its own list on 1 January 2027, less what no SDK calls.
const MOUNTED = ["payment", "customer", "invoice", "product", "transactions", "account", "standard", "sms"];

const folder = join(__dirname, "../../src/resources");
const calls = readdirSync(folder).flatMap((file) =>
  [...readFileSync(join(folder, file), "utf8").matchAll(/["'`](\/[^"'`$?]*)/g)].map(
    ([, path]) => [file, path] as const
  )
);

describe("every path is one the server answers on", () => {
  it("finds the calls", () => expect(calls.length).toBeGreaterThan(50));

  it.each(calls)("%s %s", (_file, path) => {
    expect(path).toMatch(new RegExp(`^/api/v\\d+/(${MOUNTED.join("|")})(/|$)`));
  });
});
