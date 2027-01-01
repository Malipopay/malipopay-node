// Checks the package a merchant really installs, not the source tree:
// packs it, installs it in an empty folder, loads it both ways and resolves its
// types both ways. 1.1.0 passed every test here and still failed on
// require("malipopay"), because its package.json named files the build never made.
//
// Run after `npm run build`:  npm run test:package
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const tsc = createRequire(join(root, "package.json")).resolve("typescript/bin/tsc");
const typeRoots = join(root, "node_modules", "@types");
const dir = mkdtempSync(join(tmpdir(), "malipopay-package-"));
let failed = 0;

const run = (file, args, cwd = dir) =>
  execFileSync(file, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

// The guides' own payment examples, word for word. Each goes in a function, so
// a name used in two examples does not clash and CommonJS accepts their await.
const errors = ["MalipopayError", "AuthenticationError", "PermissionError", "NotFoundError", "ValidationError", "RateLimitError", "ApiError", "ConnectionError"];
const guides = ["README.md", "docs/payments.md", "docs/getting-started.md", "docs/error-handling.md"]
  .flatMap((file) => [...readFileSync(join(root, file), "utf8").matchAll(/```typescript\n([\s\S]*?)```/g)])
  .map(([, code]) => code)
  .filter((code) => /client\.payments\./.test(code) && !/\{ \.\.\. \}|"express"/.test(code))
  .map((code) => `import { Malipopay, type CollectionParams, type PaymentResponse, ${errors.join(", ")} } from "malipopay";
${/const client\b/.test(code) ? "" : "declare const client: Malipopay;\n"}declare const db: any; declare const reference: string;
export async function guide() {
${code.replace(/^import [\s\S]*?from "malipopay";$/gm, "")}
}
`);

const check = (name, fn) => {
  try {
    fn();
    console.log(`ok    ${name}`);
  } catch (err) {
    failed += 1;
    const text = `${err.stdout ?? ""}${err.stderr ?? ""}` || err.message;
    const lines = text.split("\n").filter((l) => /error|cannot find/i.test(l));
    console.log(`FAIL  ${name}`);
    for (const line of lines.length ? lines : [text]) console.log(`      ${line.trim().split("/").pop()}`);
  }
};

try {
  const [{ filename }] = JSON.parse(
    run("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", dir], root)
  );
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "merchant", private: true }));
  run("npm", ["install", "--ignore-scripts", "--no-audit", "--no-fund", join(dir, filename)]);

  check("require() loads the client", () =>
    run("node", ["-e", `const { Malipopay } = require("malipopay"); new Malipopay("k").payments.collect.call;`])
  );
  check("import loads the client", () =>
    run("node", ["--input-type=module", "-e", `import { Malipopay } from "malipopay"; new Malipopay("k").payments.collect.call;`])
  );

  const use = `import { Malipopay, ConnectionError, type PaginatedResponse, type PaymentResponse } from "malipopay";
const client: Malipopay = new Malipopay("k", { retries: 0 });
export const payment: Promise<PaymentResponse> = client.payments.collect({
  description: "Order 1", amount: 1000, phoneNumber: "255700000000",
});
export const found: Promise<PaginatedResponse<PaymentResponse>> = client.payments.search({ customerReference: "ORDER-1" });
export const isLost = (e: unknown): boolean => e instanceof ConnectionError;
export const wrong = async () => {
  // @ts-expect-error a call hands back the payment, not { success, data }
  (await payment).data;
  // @ts-expect-error no payment ever has this status
  (await payment).status === "COMPLETED";
  // @ts-expect-error null when no payment has this reference
  (await client.payments.get("X")).reference;
};
// @ts-expect-error a wrong option must be refused, or the types resolved to any
new Malipopay("k", { retries: "many" });
`;
  if (guides.length < 15) throw new Error(`only ${guides.length} guide examples found: has the guides' layout changed?`);
  const types = [
    ["require, node16", "commonjs", "node16", "node16"],
    ["import, node16", "module", "node16", "node16"],
    ["import, bundler", "module", "esnext", "bundler"],
    ["older tools, node10", "commonjs", "commonjs", "node10"],
  ];
  types.forEach(([name, type, module, moduleResolution], i) => {
    const sub = join(dir, `types-${i}`);
    mkdirSync(sub);
    writeFileSync(join(sub, "package.json"), JSON.stringify({ type }));
    writeFileSync(join(sub, "use.ts"), use);
    guides.forEach((code, n) => writeFileSync(join(sub, `guide-${n}.ts`), code));
    check(`types resolve: ${name}`, () =>
      run(process.execPath, [
        tsc, "--noEmit", "--strict", "--target", "es2022", "--lib", "es2022",
        "--typeRoots", typeRoots, "--types", "node", "--skipLibCheck",
        "--module", module, "--moduleResolution", moduleResolution,
        ...["use.ts", ...guides.map((_, n) => `guide-${n}.ts`)].map((f) => join(sub, f)),
      ])
    );
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}

if (failed) {
  console.error(`\n${failed} check(s) failed on the packed package`);
  process.exit(1);
}
console.log("\nThe packed package loads and its types resolve both ways.");
