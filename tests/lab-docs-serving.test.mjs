/**
 * Verifies the Next.js app actually serves every discovered docs page over HTTP,
 * from the same origin as /api/lab/execute. Builds and starts the real server.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3100 + Math.floor(Math.random() * 400);
const BASE = `http://127.0.0.1:${PORT}`;

import { LANGUAGES, DEFAULT_LOCALE, allDocs } from "./lab-helpers.mjs";

let server;

async function waitForServer(timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(BASE, { signal: AbortSignal.timeout(5000) });
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not come up on ${BASE}`);
}

before(async () => {
  execFileSync("npx", ["next", "build"], { cwd: ROOT, stdio: "inherit" });
  server = spawn("npx", ["next", "start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: "ignore",
  });
  await waitForServer();
}, { timeout: 300_000 });

after(() => server?.kill("SIGTERM"));

// The home page is a way in, not the index. It leads with a running example
// and gives each language a card naming its first few chapters; the complete
// list lives in the rail, the header menu, and the sitemap. This checks the way
// in, and the sitemap check below covers what the home page stopped promising.
test("index page is served and leads into every language", async () => {
  const html = await (await fetch(BASE)).text();

  // No ordering assertion: the hero promotes BSV above the cards on purpose,
  // so document order stopped meaning reading order the moment the home page
  // stopped being the index.
  for (const language of LANGUAGES) {
    const first = allDocs().find((d) => d.language === language);
    if (!first) continue;
    assert.ok(
      html.includes(`/docs/${DEFAULT_LOCALE}/${language}/${first.topic}`),
      `home page does not link into ${language}`
    );
  }
});

test("the parked lab is absent until an example has loaded", async () => {
  // Given pages before any client-side example load
  // When rendered by the production server
  const pages = await Promise.all([
    fetch(BASE).then((response) => response.text()),
    fetch(`${BASE}/docs/en/bsv/introduction`).then((response) => response.text()),
  ]);

  // Then no empty fixed terminal is exposed
  for (const html of pages) assert.doesNotMatch(html, /The lab terminal is empty/);
});

test("the sitemap lists every chapter", async () => {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  for (const { language, topic } of allDocs()) {
    assert.ok(
      xml.includes(`/docs/${DEFAULT_LOCALE}/${language}/${topic}`),
      `sitemap is missing ${language}/${topic}`
    );
  }
});

test("all discovered docs pages are served as rendered HTML", async () => {
  for (const { language, topic } of allDocs()) {
    {
      const url = `${BASE}/docs/${DEFAULT_LOCALE}/${language}/${topic}`;
      const res = await fetch(url);
      assert.equal(res.status, 200, `${url} -> ${res.status}`);
      const html = await res.text();
      // MDX body compiled, not echoed raw
      assert.match(html, /<h1/, `${url}: no rendered heading`);
      assert.match(html, /<pre/, `${url}: no rendered code block`);
      // YAML frontmatter must not leak into the page body
      assert(!html.includes(`topic: ${topic}`), `${url}: frontmatter leaked`);
      assert(!html.includes("runtime:"), `${url}: frontmatter leaked`);
    }
  }
});

test("GFM tables in docs render as tables", async () => {
  const html = await (await fetch(`${BASE}/docs/en/verilog/basic-syntax`)).text();
  assert.match(html, /<table/);
});

test("invalid docs locale, language, and topic return 404", async () => {
  // The route calls notFound() rather than rendering an error string, so the
  // status is the thing to check.
  const responses = await Promise.all([
    fetch(`${BASE}/docs/fr/verilog/basic-syntax`),
    fetch(`${BASE}/docs/en/nope/basic-syntax`),
    fetch(`${BASE}/docs/en/verilog/nope`),
  ]);
  for (const response of responses) assert.equal(response.status, 404);
});

test("docs and /api/lab/execute are served from the same origin", async () => {
  const res = await fetch(`${BASE}/api/lab/execute`, { method: "POST" });
  assert.notEqual(res.status, 404, "execute route not mounted on the docs origin");
});
