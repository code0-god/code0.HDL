import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, dirname } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(resolve(ROOT, path), "utf8");

function assertInOrder(source, ...snippets) {
  let offset = 0;
  for (const snippet of snippets) {
    const next = source.indexOf(snippet, offset);
    assert.notEqual(next, -1, `missing ${snippet}`);
    offset = next + snippet.length;
  }
}

test("Piston Compose uses immutable image and private configurable bind address", () => {
  const compose = read("infra/piston/docker-compose.yml");
  assert.match(
    compose,
    /image: ghcr\.io\/engineer-man\/piston@sha256:2f66b7456189c4d713aa986d98eccd0b6ee16d26c7ec5f21b30e942756fd127a/
  );
  assert.doesNotMatch(compose, /ghcr\.io\/engineer-man\/piston:latest/);
  assert.match(compose, /host_ip: "\$\{PISTON_BIND_ADDRESS:-127\.0\.0\.1\}"/);
});

test("Piston defaults cap every job stage at 704 MiB and allow eight concurrent jobs", () => {
  const compose = read("infra/piston/docker-compose.yml");
  assert.match(compose, /PISTON_COMPILE_MEMORY_LIMIT: "738197504"/);
  assert.match(compose, /PISTON_RUN_MEMORY_LIMIT: "738197504"/);
  assert.match(compose, /PISTON_MAX_CONCURRENT_JOBS: "8"/);
  assert.match(compose, /mem_limit: 6g/);
});

test("BSC and firtool archives use upstream hashes before atomic cache replacement", () => {
  const installer = read("infra/piston/install-package.sh");
  assert.match(installer, /BSC_SHA256=6ca042bfb7b536ee23e9cffca2d3b8fbe72b851c6628c0b97f6ac9558291bc3e/);
  assert.match(installer, /FIRTOOL_SHA256=11eed2d6487bd547fc024905d9f92b205e5f69d4967668f5eb0ce1a91a91da8b/);
  assert.match(installer, /https:\/\/github\.com\/B-Lang-org\/bsc\/discussions\/946/);
  assert.match(installer, /firrtl-bin-linux-x64\.tar\.gz\.sha256/);
  assert.match(installer, /\. "\$HERE\/verified-download\.sh"/);
  assert.match(installer, /verified_download "\$out" "\$expected" download_url/);
  assert.doesNotMatch(installer, /curl[^\n]*\|\s*tar/);
});

test("sbt archive cache is verified before extraction and never streamed into tar", () => {
  const stage = read("infra/piston/stage-chisel-jars.sh");
  assert.match(stage, /SBT_SHA256=cd17daae220ff264faa4251334522444518584f0eb2ee82da01523a9b9002b7e/);
  assert.match(stage, /sbt-1\.12\.14\.tgz\.sha256/);
  assert.match(stage, /\. "\$HERE\/verified-download\.sh"/);
  assert.match(stage, /verified_download "\$SBT_ARCHIVE" "\$SBT_SHA256" download_sbt "\$url"/);
  assertInOrder(stage, "ensure_sbt_archive \"$url\"", 'tar -xzf "$SBT_ARCHIVE" -C "$SBT_DIR"');
  assert.doesNotMatch(stage, /curl[^\n]*\|\s*tar/);
});

test("lab runtime keeps BSV VPI simulation inside its packaged toolchain", () => {
  const installer = read("infra/piston/install-package.sh");
  assert.match(installer, /base64 env printf date diff file which uname;/);

  for (const path of [
    "docs/bsv/embedding-c-in-bsv/examples/scalar-link/example.yaml",
    "docs/bsv/embedding-c-in-bsv/examples/packed-signed/example.yaml",
    "docs/bsv/embedding-c-in-bsv/examples/width-wrapper/example.yaml",
  ]) {
    const metadata = read(path);
    assert.match(metadata, /&& vvp sim\.out"/);
    assert.doesNotMatch(metadata, /&& \.\/sim\.out"/);
  }
});

test("verified download replaces corrupt bytes and rejects a bad local download", () => {
  const directory = mkdtempSync(resolve(tmpdir(), "piston-verified-download-"));
  const good = resolve(directory, "good");
  const bad = resolve(directory, "bad");
  const cache = resolve(directory, "cache.tgz");
  const rejected = resolve(directory, "rejected.tgz");
  writeFileSync(good, "known-good archive bytes\n");
  writeFileSync(bad, "changed archive bytes\n");
  writeFileSync(cache, "corrupt cache bytes\n");

  try {
    execFileSync(
      "bash",
      [
        "-ceu",
        [
          'source "$HELPER"',
          'expected=$(sha256_file "$GOOD")',
          'calls=0',
          'download() { calls=$((calls + 1)); cp "$FIXTURE" "$1"; }',
          'verified_download "$CACHE" "$expected" download',
          'cmp -s "$CACHE" "$GOOD"',
          '[ "$(sha256_file "$CACHE")" = "$expected" ]',
          'verified_download "$CACHE" "$expected" download',
          '[ "$calls" -eq 1 ]',
          'FIXTURE="$BAD"',
          'if verified_download "$REJECTED" "$expected" download; then exit 1; fi',
          '[ "$calls" -eq 2 ]',
          '[ ! -e "$REJECTED" ]',
          '[ ! -e "$REJECTED.tmp.$$" ]',
          'cmp -s "$CACHE" "$GOOD"',
        ].join("\n"),
      ],
      {
        env: {
          ...process.env,
          HELPER: resolve(ROOT, "infra/piston/verified-download.sh"),
          GOOD: good,
          BAD: bad,
          CACHE: cache,
          REJECTED: rejected,
          FIXTURE: good,
        },
      }
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
