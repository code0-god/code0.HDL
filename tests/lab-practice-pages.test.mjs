import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { problemHome } from "./lab-helpers.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 3500 + Math.floor(Math.random() * 300);
const BASE = `http://127.0.0.1:${PORT}`;
const CHAPTER_PROBLEMS = {
  introduction: [
    "first-steps/intro-counter",
    "first-steps/guarded-counter",
    "first-steps/rule-order",
  ],
  "lexical-elements": [
    "lexical-elements/literal-value",
    "lexical-elements/literal-width",
    "lexical-elements/dont-care-default",
  ],
  packages: [
    "packages/package-value",
    "packages/package-guard",
    "packages/package-limit",
  ],
  types: [
    "types/narrowing",
    "types/bit-width",
    "types/signedness",
    "types/polymorphism",
  ],
  "modules-and-interfaces": [
    "modules-and-interfaces/value-method",
    "modules-and-interfaces/action-method",
    "modules-and-interfaces/actionvalue-method",
    "scheduling/implicit-condition",
    "modules-and-interfaces/clear-enable-counter",
  ],
  "static-and-dynamic-semantics": [
    "rules/atomic-update",
    "static-and-dynamic-semantics/rule-conflict",
    "static-and-dynamic-semantics/ordered-rule-transitions",
  ],
  "user-defined-types": [
    "data-types/enum-stage",
    "data-types/struct-request",
    "data-types/tagged-union",
  ],
  "typeclasses-and-provisos": [
    "typeclasses-and-provisos/priority-instance",
    "types/width-proviso",
    "typeclasses-and-provisos/custom-bits",
  ],
  "variable-declarations-and-statements": [
    "variable-declarations-and-statements/overloaded-literals",
    "variable-declarations-and-statements/register-selection",
    "variable-declarations-and-statements/control-flow-function",
  ],
  expressions: [
    "expressions/parity-frame",
    "expressions/action-value",
    "expressions/rule-expression",
    "expressions/select-op",
  ],
};
const IDS = Object.values(CHAPTER_PROBLEMS).flat();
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

test("each problem's home chapter links it, and carries its anchor", async () => {
  // The reference chapters these problems hung off are now textbook chapters;
  // a problem's callout sits in the first chapter of the course that lists it.
  const byChapter = new Map();
  for (const id of IDS) {
    const home = problemHome("bsv", id);
    assert.ok(home, `${id} has no home chapter`);
    byChapter.set(home.id, [...(byChapter.get(home.id) ?? []), id]);
  }
  for (const [chapter, problemIds] of byChapter) {
    const html = await (await fetch(`${BASE}/learn/en/bsv/${chapter}`)).text();

    for (const id of problemIds) {
      assert.match(html, new RegExp(`href="/practice/en/bsv/${id}(?:\\?from=chapter)?"`), `${chapter} does not link ${id}`);
      assert.match(html, new RegExp(`id="practice-${id.replaceAll("/", "-")}"`), `${chapter} has no anchor for ${id}`);
    }
    assert.doesNotMatch(html, PRIVATE_GRADER_DATA);
  }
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

function problemIds(language) {
  const root = resolve(ROOT, "practice", language);
  return readdirSync(root, { withFileTypes: true })
    .filter((chapter) => chapter.isDirectory())
    .flatMap((chapter) =>
      readdirSync(resolve(root, chapter.name), { withFileTypes: true })
        .filter((problem) => problem.isDirectory() && existsSync(resolve(root, chapter.name, problem.name, "problem.yaml")))
        .map((problem) => `${chapter.name}/${problem.name}`)
    );
}

const HDL_PRIVATE = /PRACTICE_PASS|practice_tb|TrustedTestbench|Reference\.(?:v|scala)/;

for (const language of ["verilog", "chisel"]) {
  test(`${language} Practice index, details, and sitemap are served in both locales`, async () => {
    const ids = problemIds(language);
    assert.ok(ids.length > 0);
    const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
    for (const locale of ["en", "ko"]) {
      const index = await fetch(`${BASE}/practice/${locale}/${language}`);
      const html = await index.text();
      assert.equal(index.status, 200);
      for (const id of ids) {
        assert.match(html, new RegExp(`/practice/${locale}/${language}/${id}`));
        assert.match(xml, new RegExp(`/practice/${locale}/${language}/${id}`));
        const detail = await fetch(`${BASE}/practice/${locale}/${language}/${id}`);
        const detailHtml = await detail.text();
        assert.equal(detail.status, 200, `${locale}/${language}/${id}`);
        assert.match(detailHtml, /data-practice-workspace="true"/);
        assert.doesNotMatch(detailHtml, HDL_PRIVATE);
      }
      assert.doesNotMatch(html, HDL_PRIVATE);
    }
  });
}

test("unknown HDL Practice routes return 404", async () => {
  const responses = await Promise.all([
    fetch(`${BASE}/practice/en/vhdl`),
    fetch(`${BASE}/practice/en/verilog/module/nope`),
    fetch(`${BASE}/practice/en/chisel/first-steps/intro-counter`),
  ]);
  for (const response of responses) assert.equal(response.status, 404);
});
