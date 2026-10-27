import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serveChiselAsset } from "../lib/chisel-runtime/serve.ts";

test("immutable runtime route serves raw bytes with correct conditional and range semantics", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "code0-chisel-route-"));
  const previous = process.env.CHISEL_RUNTIME_DIR;
  process.env.CHISEL_RUNTIME_DIR = directory;
  t.after(async () => {
    if (previous === undefined) delete process.env.CHISEL_RUNTIME_DIR;
    else process.env.CHISEL_RUNTIME_DIR = previous;
    await rm(directory, { recursive: true, force: true });
  });
  const bytes = Buffer.from("PK0123456789");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const assets = [{ name: "test.jar", sha256, size: bytes.length }];
  const setHash = createHash("sha256").update(JSON.stringify(assets)).digest("hex");
  await mkdir(join(directory, setHash));
  await writeFile(join(directory, setHash, "test.jar"), bytes);
  await writeFile(join(directory, setHash, "manifest.json"), JSON.stringify({ setHash, assets }));
  const get = (headers = {}, method = "GET", path = [setHash, "test.jar"]) =>
    serveChiselAsset(new Request("http://localhost/chisel-runtime/" + path.join("/"), { headers, method }), path);

  await t.test("full response preserves bytes, strong ETag, cache policy and no encoding", async () => {
    const response = await get({ "accept-encoding": "gzip, br" });
    assert.equal(response.status, 200);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes);
    assert.equal(response.headers.get("etag"), `"${sha256}"`);
    assert.equal(response.headers.get("accept-ranges"), "bytes");
    assert.equal(response.headers.get("content-encoding"), null);
    assert.match(response.headers.get("cache-control"), /public, max-age=31536000, immutable/);
    assert.match(response.headers.get("cache-control"), /no-transform/);
  });
  for (const [range, start, end] of [["bytes=0-3", 0, 3], ["bytes=4-", 4, 11], ["bytes=-2", 10, 11], ["bytes=5-999", 5, 11]]) {
    await t.test(range, async () => {
      const response = await get({ range });
      assert.equal(response.status, 206);
      assert.equal(response.headers.get("content-range"), `bytes ${start}-${end}/12`);
      assert.equal(response.headers.get("content-length"), String(end - start + 1));
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes.subarray(start, end + 1));
      assert.equal(response.headers.get("etag"), `"${sha256}"`);
    });
  }
  await t.test("unsatisfiable ranges return 416", async () => {
    for (const range of ["bytes=12-", "bytes=8-2", "bytes=-0"]) {
      const response = await get({ range });
      assert.equal(response.status, 416);
      assert.equal(response.headers.get("content-range"), "bytes */12");
    }
  });
  await t.test("weak conditional GET matches and returns no bytes", async () => {
    const response = await get({ "if-none-match": `W/"${sha256}"` });
    assert.equal(response.status, 304);
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  });
  await t.test("If-Range needs the exact strong validator", async () => {
    for (const validator of ['"other"', `W/"${sha256}"`, "Wed, 21 Oct 2015 07:28:00 GMT"]) {
      assert.equal((await get({ range: "bytes=0-3", "if-range": validator })).status, 200);
    }
    assert.equal((await get({ range: "bytes=0-3", "if-range": `"${sha256}"` })).status, 206);
  });
  await t.test("HEAD ignores range and reports full size without a body", async () => {
    const response = await get({ range: "bytes=0-3" }, "HEAD");
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("content-length"), "12");
    assert.equal((await response.arrayBuffer()).byteLength, 0);
  });
  await t.test("unknown versions, names, and traversal never expose files", async () => {
    for (const path of [[setHash, "../test.jar"], [setHash, "other.jar"], ["../", "test.jar"], [setHash, "manifest.json"], [setHash, "test.jar", "x"]])
      assert.equal((await get({}, "GET", path)).status, 404);
  });
});
