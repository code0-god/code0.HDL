import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = join(import.meta.dir, "..");
const outdir = join(root, "dist");
await mkdir(outdir, { recursive: true });
const result = await Bun.build({
  entrypoints: [join(import.meta.dir, "worker.ts"), join(import.meta.dir, "client.ts")],
  outdir,
  target: "browser",
  format: "esm",
  splitting: false,
  minify: false,
});
for (const message of result.logs) console.error(message);
assert(result.success, "Prototype browser bundle failed");
console.log("BSV_BROWSER_BUNDLE_PASS", result.outputs.map(output => ({
  path: output.path, bytes: output.size,
})));
