/**
 * Verifies the Next.js app actually serves every discovered docs page over HTTP,
 * from the same origin as /api/lab/execute. Builds and starts the real server.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NEXT_CLI = resolve(ROOT, "node_modules/next/dist/bin/next");
const PORT = 10_000 + (process.pid % 40_000);
const BASE = `http://127.0.0.1:${PORT}`;

import { LANGUAGES, DEFAULT_LOCALE, allDocs, topicsFor } from "./lab-helpers.mjs";

async function navigationFor(locale, language, currentTopic) {
  const source = readFileSync(resolve(ROOT, "lib/docs-navigation.ts"), "utf8");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  }).outputText;
  const { chapterNavigation } = await import(`data:text/javascript,${encodeURIComponent(javascript)}`);
  return chapterNavigation({
    locale,
    language,
    currentTopic,
    topics: topicsFor(language),
  });
}

let server;

function waitForServer(child, timeoutMs = 90_000) {
  return new Promise((resolveReady, reject) => {
    let output = "";
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error(`server did not become ready on ${BASE}\n${output}`));
    }, timeoutMs);

    const onOutput = (chunk) => {
      output += chunk;
      if (!output.includes("Ready in")) return;
      cleanup();
      child.stdout.resume();
      child.stderr.resume();
      resolveReady();
    };
    const onExit = (code, signal) => {
      cleanup();
      reject(new Error(`server exited before readiness (${code ?? signal})\n${output}`));
    };
    const cleanup = () => {
      clearTimeout(timeout);
      child.stdout.off("data", onOutput);
      child.stderr.off("data", onOutput);
      child.off("exit", onExit);
    };

    child.stdout.on("data", onOutput);
    child.stderr.on("data", onOutput);
    child.once("exit", onExit);
  });
}

before(async () => {
  execFileSync(process.execPath, [NEXT_CLI, "build"], { cwd: ROOT, stdio: "inherit" });
  server = spawn(process.execPath, [NEXT_CLI, "start", "-p", String(PORT)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
  });
  await waitForServer(server);
}, { timeout: 300_000 });

after(async () => {
  if (!server || server.exitCode !== null) return;

  const exited = once(server, "exit", { signal: AbortSignal.timeout(5000) });
  server.kill("SIGTERM");
  try {
    await exited;
  } catch {
    const killed = once(server, "exit", { signal: AbortSignal.timeout(5000) });
    server.kill("SIGKILL");
    await killed;
  }
});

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

test("chapter navigation omits previous when the current chapter is first", async () => {
  // Given the first chapter in canonical order
  const [first] = topicsFor("bsv");
  assert.ok(first);

  // When its navigation contract is derived
  const navigation = await navigationFor("en", "bsv", first);

  // Then only the canonical next chapter is linked
  assert.equal(navigation?.previous, undefined);
  assert.deepEqual(navigation?.next, {
    slug: topicsFor("bsv")[1],
    href: `/docs/en/bsv/${topicsFor("bsv")[1]}`,
  });
});

test("chapter navigation links both neighbors when the current chapter is in the middle", async () => {
  // Given a chapter with canonical neighbors on both sides
  const topics = topicsFor("bsv");
  const middleIndex = Math.floor(topics.length / 2);
  const current = topics[middleIndex];
  assert.ok(current);

  // When its navigation contract is derived
  const navigation = await navigationFor("ko", "bsv", current);

  // Then both links use the adjacent canonical slugs
  assert.deepEqual(navigation?.previous, {
    slug: topics[middleIndex - 1],
    href: `/docs/ko/bsv/${topics[middleIndex - 1]}`,
  });
  assert.deepEqual(navigation?.next, {
    slug: topics[middleIndex + 1],
    href: `/docs/ko/bsv/${topics[middleIndex + 1]}`,
  });
});

test("chapter navigation omits next when the current chapter is last", async () => {
  // Given the last chapter in canonical order
  const topics = topicsFor("bsv");
  const last = topics.at(-1);
  assert.ok(last);

  // When its navigation contract is derived
  const navigation = await navigationFor("en", "bsv", last);

  // Then only the canonical previous chapter is linked
  assert.deepEqual(navigation?.previous, {
    slug: topics.at(-2),
    href: `/docs/en/bsv/${topics.at(-2)}`,
  });
  assert.equal(navigation?.next, undefined);
});

test("chapter navigation rejects a current chapter outside canonical order", async () => {
  // Given a topic absent from canonical order
  // When its navigation contract is derived
  const navigation = await navigationFor("en", "bsv", "not-a-canonical-topic");

  // Then no navigation contract is produced
  assert.equal(navigation, null);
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
