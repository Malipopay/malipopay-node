// Checks the package a merchant really installs, not the source tree:
// packs it, installs it in an empty folder, loads it both ways and resolves its
// types both ways. 1.1.0 passed every test here and still failed on
// require("malipopay"), because its package.json named files the build never made.
//
// Run after `npm run build`:  npm run test:package
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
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

const check = (name, fn) => {
  try {
    fn();
    console.log(`ok    ${name}`);
  } catch (err) {
    failed += 1;
    const text = `${err.stdout ?? ""}${err.stderr ?? ""}` || err.message;
    const line = text.split("\n").find((l) => /error|cannot find/i.test(l)) ?? text;
    console.log(`FAIL  ${name}\n      ${line.trim()}`);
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

  const source = `import { Malipopay, ConnectionError, type ApiResponse, type PaymentResponse } from "malipopay";
const client: Malipopay = new Malipopay("k", { retries: 0 });
export const payment: Promise<ApiResponse<PaymentResponse>> = client.payments.collect({
  description: "Order 1", amount: 1000, phoneNumber: "255700000000",
});
export const isLost = (e: unknown): boolean => e instanceof ConnectionError;
// @ts-expect-error a wrong option must be refused, or the types resolved to any
new Malipopay("k", { retries: "many" });
`;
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
    writeFileSync(join(sub, "use.ts"), source);
    check(`types resolve: ${name}`, () =>
      run(process.execPath, [
        tsc, "--noEmit", "--strict", "--target", "es2022", "--lib", "es2022",
        "--typeRoots", typeRoots, "--types", "node", "--skipLibCheck",
        "--module", module, "--moduleResolution", moduleResolution, join(sub, "use.ts"),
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
