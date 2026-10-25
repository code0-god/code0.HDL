import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

const root = resolve(import.meta.dir, "../../../..");
const assets = join(root, "public/wasm/bsc/2026.07.1-stp-1");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const manifest = JSON.parse(await readFile(join(assets, "manifest.json"), "utf8"));
assert.equal(manifest.source.compilerSha256,
  "8264753692095395005feb4e6fd2563f1cedaef7016bd78f718508ffe913b33b");
const paths = [
  "infra/wasm/bsc/browser/product-worker.ts",
  "infra/wasm/bsc/bun.lock",
  "lib/lab/bsv-command.ts",
  "lib/lab/execution.ts",
  "lib/lab/runtimes.ts",
  "lib/lab/verilog-engine.ts",
];
const workerSources = [];
for (const path of paths) {
  const bytes = await readFile(join(root, path));
  workerSources.push({ path, bytes: bytes.length, sha256: sha256(bytes) });
}
const bundle = await Bun.build({
  entrypoints: [join(root, paths[0])], target: "browser", format: "esm", minify: true,
});
assert(bundle.success, "BSV Worker bundle failed");
assert.equal(bundle.outputs.length, 1);
const worker = Buffer.from(await bundle.outputs[0].arrayBuffer());
await writeFile(join(assets, "worker.js"), worker);
const files = [
  ...manifest.files.filter(({ path }) => path !== "worker.js"),
  { path: "worker.js", bytes: worker.length, sha256: sha256(worker) },
].sort((left, right) => left.path.localeCompare(right.path));
await writeFile(join(assets, "manifest.json"), JSON.stringify({ ...manifest, files, workerSources }) + "\n");
console.log("BSV_PRODUCT_WORKER_PASS", worker.length, sha256(worker));
