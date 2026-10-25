// bun package-assets.mjs <bsc.wasm> <matching release lib directory> <build root>
import { copyFile, cp, mkdir, readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import assert from "node:assert/strict";

const [compiler, libraryRoot, buildRoot] = process.argv.slice(2);
assert(compiler && libraryRoot && buildRoot,
  "Pass the real-solver BSC WASM, matching lib directory and isolated build root");
const output = resolve(import.meta.dir, "../dist/assets");
await mkdir(output, { recursive: true });
const files = [];
for (const directory of ["Libraries", "Verilog"]) {
  const root = join(libraryRoot, directory);
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  for (const entry of entries.filter(entry => entry.isFile())) {
    const path = join(entry.parentPath, entry.name);
    const name = path.slice(libraryRoot.length + 1);
    const bytes = await Bun.file(path).arrayBuffer();
    files.push({
      path: name,
      content: Buffer.from(bytes).toString("base64"),
      sha256: new Bun.CryptoHasher("sha256").update(bytes).digest("hex"),
    });
  }
}
files.sort((left, right) => left.path.localeCompare(right.path));
assert(files.some(file => file.path === "Libraries/Prelude.bo"));
assert(files.some(file => file.path === "Verilog/main.v"));
assert(files.some(file => file.path === "Verilog/RegN.v"));
await copyFile(compiler, join(output, "bsc.wasm"));
await Bun.write(join(output, "libraries.json"), JSON.stringify(files));
await copyFile(join(dirname(libraryRoot), "COPYING"), join(output, "COPYING"));
await cp(join(dirname(libraryRoot), "LICENSES"), join(output, "LICENSES"), { recursive: true });
for (const [source, name] of [
  ["solver-install/stp/licenses", "stp-wasm"],
  ["solver-install/runtime/licenses", "llvm-wasm"],
  ["solver-install/yices-inactive/licenses", "inactive-yices-linkage"],
]) {
  await cp(join(buildRoot, source), join(output, "LICENSES", name), { recursive: true });
}
const ghcDocs = join(buildRoot, "toolchain/prefix-910/wasm32-wasi-ghc/lib/doc");
for (const entry of await readdir(ghcDocs, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || entry.name !== "LICENSE") continue;
  const source = join(entry.parentPath, entry.name);
  const destination = join(output, "LICENSES", "ghc-wasm", source.slice(ghcDocs.length + 1));
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(source, destination);
}
for (const name of ["LICENSE-APACHE", "LICENSE-MIT"]) {
  await copyFile(resolve(import.meta.dir,
    "../node_modules/@bjorn3/browser_wasi_shim", name),
  join(output, "LICENSES", `browser-wasi-shim-${name}`));
}
await copyFile(resolve(import.meta.dir, "../../../../node_modules/zod/LICENSE"),
  join(output, "LICENSES", "zod-LICENSE"));
const wasmBytes = await Bun.file(compiler).arrayBuffer();
const manifest = {
  sourceCommit: "63665af1d123270f508d1af0d775a7d243d7eb4f",
  release: "2026.07.1",
  compilerBytes: wasmBytes.byteLength,
  compilerSha256: new Bun.CryptoHasher("sha256").update(wasmBytes).digest("hex"),
  libraries: files.map(({ path, sha256 }) => ({ path, sha256 })),
};
await Bun.write(join(output, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log("BSV_ASSETS_PACKAGED", manifest.compilerSha256, files.length);
