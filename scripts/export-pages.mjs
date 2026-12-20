import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import manifest from "../lib/chisel-runtime/manifest.json" with { type: "json" };

const sha256 = bytes => createHash("sha256").update(bytes).digest("hex");
const { assets, setHash } = manifest;
const source = join(process.env.CHISEL_RUNTIME_DIR ?? ".cache/chisel-runtime", setHash);
const target = join("out/chisel-runtime", setHash);
await access("out/404.html");
assert.equal(sha256(JSON.stringify(assets)), setHash, "Invalid reviewed runtime set hash");
assert.deepEqual(JSON.parse(await readFile(join(source, "manifest.json"), "utf8")), manifest);
await mkdir(target, { recursive: true });
for (const { name, size, sha256: digest } of assets) {
  assert.match(name, /^[\w.+-]+\.jar$/);
  const bytes = await readFile(join(source, name));
  assert.equal(bytes.length, size, name);
  assert.equal(sha256(bytes), digest, `${name}: runtime SHA-256 mismatch`);
  await writeFile(join(target, name), bytes);
}
await writeFile("out/CNAME", "hdl.code0.ai.kr\n");
await writeFile("out/.nojekyll", "");
console.log(`Published ${assets.length} verified JARs to ${target}`);
