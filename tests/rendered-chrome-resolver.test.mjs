import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { CHROME_ENV, resolveChrome } from "./helpers/rendered-chrome.mjs";

function fakeBrowser(directory, name) {
  const path = join(directory, name);
  writeFileSync(path, "#!/bin/sh\nexit 0\n");
  chmodSync(path, 0o755);
  return path;
}

test("an explicit option wins and is never substituted", () => {
  const directory = mkdtempSync(join(tmpdir(), "code0-chrome-"));
  try {
    const browser = fakeBrowser(directory, "my-chrome");
    assert.deepEqual(resolveChrome({ option: browser, env: { PATH: "" }, platform: "linux" }), { path: browser, source: "option" });
    assert.throws(
      () => resolveChrome({ option: join(directory, "missing"), env: { PATH: directory, [CHROME_ENV]: browser }, platform: "linux" }),
      { code: "CHROME_NOT_EXECUTABLE" }
    );
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("the environment variable is explicit too, by absolute path or PATH name", () => {
  const directory = mkdtempSync(join(tmpdir(), "code0-chrome-"));
  try {
    const browser = fakeBrowser(directory, "chromium");
    assert.deepEqual(resolveChrome({ env: { PATH: "", [CHROME_ENV]: browser }, platform: "darwin" }), { path: browser, source: "env" });
    assert.deepEqual(resolveChrome({ env: { PATH: directory, [CHROME_ENV]: "chromium" }, platform: "darwin" }), { path: browser, source: "env" });
    assert.throws(() => resolveChrome({ env: { PATH: directory, [CHROME_ENV]: "firefox" }, platform: "linux" }), { code: "CHROME_NOT_EXECUTABLE" });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("platform defaults search PATH on Linux and fail loudly when nothing is installed", () => {
  const directory = mkdtempSync(join(tmpdir(), "code0-chrome-"));
  try {
    const empty = join(directory, "empty");
    mkdirSync(empty);
    assert.throws(() => resolveChrome({ env: { PATH: empty }, platform: "linux" }), (error) => {
      assert.equal(error.code, "CHROME_NOT_FOUND");
      assert.match(error.message, /google-chrome, google-chrome-stable, chromium, chromium-browser/);
      assert.match(error.message, /do not skip/);
      return true;
    });
    const browser = fakeBrowser(directory, "google-chrome-stable");
    assert.deepEqual(resolveChrome({ env: { PATH: `${empty}:${directory}` }, platform: "linux" }), { path: browser, source: "platform" });
    assert.throws(() => resolveChrome({ env: { PATH: directory }, platform: "freebsd" }), { code: "CHROME_NOT_FOUND" });
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("this machine resolves a browser the rendered suites can launch", () => {
  const { path, source } = resolveChrome();
  assert.ok(path.length > 0);
  assert.ok(["option", "env", "platform"].includes(source));
});
