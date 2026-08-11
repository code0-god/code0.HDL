import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3500 + Math.floor(Math.random() * 300);
const BASE = `http://127.0.0.1:${PORT}`;
const IDS = [
  "types/narrowing",
  "types/bit-width",
  "types/signedness",
  "types/polymorphism",
  "types/width-proviso",
  "modules-and-interfaces/value-method",
  "modules-and-interfaces/action-method",
  "modules-and-interfaces/actionvalue-method",
  "scheduling/implicit-condition",
  "rules/atomic-update",
  "static-and-dynamic-semantics/ordered-rule-transitions",
  "data-types/tagged-union",
  "typeclasses-and-provisos/priority-instance",
  "variable-declarations-and-statements/overloaded-literals",
  "expressions/parity-frame",
];
const PRIVATE_GRADER_DATA = /PRACTICE_PASS|Testbench\.bsv|graderCommand/;

let server;

async function waitForServer(timeoutMs = 90_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(BASE, { signal: AbortSignal.timeout(5_000) });
      if (response.ok) return;
    } catch (error) {
      if (!(error instanceof Error)) throw error;
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, 500));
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

for (const locale of ["en", "ko"]) {
  test(`practice index renders all canonical rows in ${locale}`, async () => {
    // Given a localized practice index route
    // When rendered by the production server
    const response = await fetch(`${BASE}/practice/${locale}/bsv`);
    const html = await response.text();

    // Then all problems are linked and private grader data is absent
    assert.equal(response.status, 200);
    for (const id of IDS) assert.match(html, new RegExp(`/practice/${locale}/bsv/${id}`));
    assert.match(html, new RegExp(`href="/practice/${locale}/bsv"`));
    assert.doesNotMatch(html, /https:\/\/github\.com\/code0-god\/code0\.HDL/);
    assert.doesNotMatch(html, PRIVATE_GRADER_DATA);
  });

  test(`practice detail renders prompt and workspace in ${locale}`, async () => {
    // Given a localized practice problem
    // When rendered by the production server
    const response = await fetch(`${BASE}/practice/${locale}/bsv/${IDS[0]}`);
    const html = await response.text();

    // Then MDX, collapsed result controls, and locale alternates are present
    assert.equal(response.status, 200);
    assert.match(html, /<h1/);
    assert.match(html, /data-practice-workspace="true"/);
    assert.doesNotMatch(html, /role="tablist"/);
    assert.match(html, /aria-expanded="false"/);
    assert.match(html, new RegExp(`hrefLang="${locale}"`));
    assert.doesNotMatch(html, PRIVATE_GRADER_DATA);
    assert.doesNotMatch(html, /The lab terminal is empty|Open the lab terminal/);
  });
}

test("docs link matching public practice problems", async () => {
  // Given chapters with related problems
  const types = await (await fetch(`${BASE}/docs/en/bsv/types`)).text();
  const modules = await (await fetch(`${BASE}/docs/en/bsv/modules-and-interfaces`)).text();
  const semantics = await (
    await fetch(`${BASE}/docs/en/bsv/static-and-dynamic-semantics`)
  ).text();
  const userTypes = await (await fetch(`${BASE}/docs/en/bsv/user-defined-types`)).text();
  const typeclasses = await (
    await fetch(`${BASE}/docs/en/bsv/typeclasses-and-provisos`)
  ).text();
  const statements = await (
    await fetch(`${BASE}/docs/en/bsv/variable-declarations-and-statements`)
  ).text();
  const expressions = await (await fetch(`${BASE}/docs/en/bsv/expressions`)).text();

  // When rendered, Then each chapter exposes its matching public Practice link
  assert.match(types, /href="\/practice\/en\/bsv\/types\/bit-width"/);
  assert.match(types, /id="practice-types-bit-width"/);
  assert.match(userTypes, /href="\/practice\/en\/bsv\/data-types\/tagged-union"/);
  assert.match(userTypes, /id="practice-data-types-tagged-union"/);
  assert.equal((semantics.match(/id="practice-rules-atomic-update"/g) ?? []).length, 1);
  assert.match(typeclasses, /id="practice-typeclasses-and-provisos-priority-instance"/);
  assert.match(
    statements,
    /id="practice-variable-declarations-and-statements-overloaded-literals"/
  );
  assert.match(expressions, /href="\/practice\/en\/bsv\/expressions\/parity-frame"/);
  assert.match(expressions, /id="practice-expressions-parity-frame"/);
  assert.doesNotMatch(types, PRIVATE_GRADER_DATA);
  assert.doesNotMatch(modules, PRIVATE_GRADER_DATA);
  assert.doesNotMatch(semantics, PRIVATE_GRADER_DATA);
  assert.doesNotMatch(userTypes, PRIVATE_GRADER_DATA);
  assert.doesNotMatch(typeclasses, PRIVATE_GRADER_DATA);
  assert.doesNotMatch(statements, PRIVATE_GRADER_DATA);
  assert.doesNotMatch(expressions, PRIVATE_GRADER_DATA);
});

test("sitemap lists every localized practice index and detail route", async () => {
  // Given the generated sitemap
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();

  // When inspected, Then every public Practice URL is present without grader data
  for (const locale of ["en", "ko"]) {
    assert.match(xml, new RegExp(`/practice/${locale}/bsv`));
    for (const id of IDS) assert.match(xml, new RegExp(`/practice/${locale}/bsv/${id}`));
  }
  assert.doesNotMatch(xml, PRIVATE_GRADER_DATA);
});

test("practice uses an output-only terminal with no alternate command path", () => {
  const terminal = readFileSync(resolve(ROOT, "components/lab/Terminal.tsx"), "utf-8");
  const results = readFileSync(resolve(ROOT, "components/practice/PracticeResults.tsx"), "utf-8");
  const workspace = readFileSync(resolve(ROOT, "components/practice/PracticeWorkspace.tsx"), "utf-8");

  assert.match(terminal, /interactive\?: boolean/);
  assert.match(results, /interactive=\{false\}/);
  assert.doesNotMatch(results, /onCommand/);
  assert.doesNotMatch(workspace, /fixedCommandOnly/);
});

test("practice page server wait narrows caught values", () => {
  const source = readFileSync(fileURLToPath(import.meta.url), "utf-8");
  assert.doesNotMatch(source, /catch\s*\{/);
});

test("every canonical practice detail route is statically served", async () => {
  for (const locale of ["en", "ko"]) {
    for (const id of IDS) {
      const response = await fetch(`${BASE}/practice/${locale}/bsv/${id}`);
      const html = await response.text();
      assert.equal(response.status, 200, `${locale}/${id} -> ${response.status}`);
      assert.doesNotMatch(html, PRIVATE_GRADER_DATA);
    }
  }
});

test("unknown practice routes return 404", async () => {
  const responses = await Promise.all([
    fetch(`${BASE}/practice/fr/bsv`),
    fetch(`${BASE}/practice/en/bsv/types/nope`),
  ]);
  for (const response of responses) assert.equal(response.status, 404);
});
