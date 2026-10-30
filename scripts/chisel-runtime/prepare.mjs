import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdir, mkdtemp, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { delimiter, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const source = join(root, "scripts/chisel-runtime");
const upstream = JSON.parse(await readFile(join(root, "lib/chisel-runtime/upstream.json"), "utf8"));
const destination = resolve(process.env.CHISEL_RUNTIME_DIR ?? join(root, ".cache/chisel-runtime"));
const cache = resolve(process.env.CHISEL_JAR_CACHE ?? join(root, ".cache/chisel-jars"));
const printManifest = process.argv.includes("--print-manifest");
const hash = (data) => createHash("sha256").update(data).digest("hex");
const java = (name) => process.env.JAVA_HOME ? join(process.env.JAVA_HOME, "bin", name) : name;
const scratch = await mkdtemp(join(tmpdir(), "code0-chisel-build-"));

async function command(executable, args) {
  const child = spawn(executable, args, { stdio: ["ignore", "pipe", "pipe"] });
  let text = "";
  child.stdout.on("data", (data) => { text += data; });
  child.stderr.on("data", (data) => { text += data; });
  const [code] = await once(child, "close");
  assert.equal(code, 0, `${executable}: ${text}`);
  return text;
}

try {
  assert.equal(upstream.jars.length, 81);
  const version = await command(java("javac"), ["-version"]);
  assert.match(version, /^javac 17[.\s]/, "Use JDK 17 (JAVA_HOME) for reproducible runtime builds");
  await mkdir(join(scratch, "stock"));
  await mkdir(join(scratch, "served"));
  await mkdir(cache, { recursive: true });
  for (const jar of upstream.jars) {
    let bytes;
    let downloaded = false;
    try {
      bytes = await readFile(join(cache, jar.name));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      const response = await fetch(jar.url, { signal: AbortSignal.timeout(120_000) });
      assert.equal(response.ok, true, `${jar.url}: ${response.status}`);
      bytes = Buffer.from(await response.arrayBuffer());
      downloaded = true;
    }
    assert.equal(hash(bytes), jar.sha256, `${jar.name}: upstream SHA-256 mismatch`);
    if (downloaded) await writeFile(join(cache, jar.name), bytes);
    await writeFile(join(scratch, "stock", jar.name), bytes);
    await writeFile(join(scratch, "served", jar.name), bytes);
  }
  const cp = upstream.jars.map(({ name }) => join(scratch, "stock", name)).join(delimiter);
  const bootstrap = join(scratch, "bootstrap");
  const tools = join(scratch, "tools");
  await mkdir(bootstrap);
  await mkdir(tools);
  await command(java("javac"), ["--release", "8", "-g:none", "-cp", cp, "-d", bootstrap,
    join(source, "Launcher.java"), join(source, "ArrayCompatibility.java")]);
  await command(java("javac"), ["--release", "17", "-g:none", "-cp", cp, "-d", tools,
    join(source, "Archive.java"), join(source, "PatchArray.java")]);
  await command(java("java"), ["-cp", tools + delimiter + cp, "PatchArray",
    join(scratch, "stock/scala-library-2.13.16.jar"), join(scratch, "served/scala-library-2.13.16.jar")]);
  await command(java("java"), ["-cp", tools, "Archive", bootstrap, join(scratch, "served/bootstrap.jar")]);
  const assets = [];
  for (const name of [...upstream.jars.map((jar) => jar.name), "bootstrap.jar"].sort()) {
    const bytes = await readFile(join(scratch, "served", name));
    assets.push({ name, sha256: hash(bytes), size: bytes.length });
  }
  const setHash = hash(JSON.stringify(assets));
  const manifest = { setHash, assets };
  if (printManifest) console.log(JSON.stringify(manifest, null, 2));
  else {
    const expected = JSON.parse(await readFile(join(root, "lib/chisel-runtime/manifest.json"), "utf8"));
    assert.deepEqual(manifest, expected, "Built runtime differs from the reviewed manifest");
  }
  // Publish a complete new version atomically; never overwrite an immutable URL.
  await mkdir(destination, { recursive: true });
  const target = join(destination, setHash);
  try {
    await stat(target);
    for (const asset of assets)
      assert.equal(hash(await readFile(join(target, asset.name))), asset.sha256, `Corrupt published asset: ${asset.name}`);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    const staging = await mkdtemp(join(destination, ".stage-"));
    try {
      for (const asset of assets) await copyFile(join(scratch, "served", asset.name), join(staging, asset.name));
      await writeFile(join(staging, "manifest.json"), JSON.stringify(manifest));
      await rename(staging, target);
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }
  console.error(`Verified 81 JARs and bootstrap: ${target}`);
} finally {
  await rm(scratch, { recursive: true, force: true });
}
