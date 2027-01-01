// The guides show only calls an API key may make, with fields the server reads.
// The other calls say in their own comment that a key cannot use them.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "../..");
const read = (file: string) => readFileSync(join(root, file), "utf8");
const closed: Record<string, string[]> = {
  payments: ["disburse", "approve", "confirmApproval", "dashboard", "report"],
  customers: ["create", "list", "search"],
  invoices: ["update", "approveDraft", "nextInvoiceNo", "dashboard"],
  products: ["create", "update"],
  transactions: ["list", "get", "search", "paginate"],
  account: ["transactions", "searchTransactions", "getTransaction"],
};
const notRead = /\b(unitPrice|dueDate|taxRate|invoiceId|customerId|customerName|customer_name|callbackUrl|callback_url|redirectUrl|bankCode|MOBILE_MONEY|expiresIn|paymentUrl)\b/;
const files = ["README.md", ...["docs", "examples"].flatMap((folder) => readdirSync(join(root, folder)).map((file) => `${folder}/${file}`))];
const code = (file: string) => (file.endsWith(".md") ? [...read(file).matchAll(/```\w+\n([\s\S]*?)```/g)].map(([, block]) => block) : [read(file)]);

describe("the guides", () => {
  it.each(files)("%s shows only what an API key can do", (file) => {
    for (const block of code(file)) {
      for (const [resource, methods] of Object.entries(closed)) {
        expect(block).not.toMatch(new RegExp(`\\.${resource}\\.(${methods.join("|")})\\(`));
      }
      expect(block).not.toMatch(notRead);
      if (/\.collect\(/.test(block)) expect(block).not.toMatch(/\bprovider\b/);
    }
  });

  it.each(Object.entries(closed).flatMap(([resource, methods]) => methods.map((method) => [resource, method])))(
    "%s.%s says that it needs a dashboard sign-in",
    (resource, method) => {
      const source = read(`src/resources/${resource}.ts`);
      const before = source.slice(0, source.indexOf(`async ${method}(`));
      expect(before.slice(before.lastIndexOf("\n\n"))).toContain("not open to API keys yet");
    },
  );
});
