/**
 * One learner's path through each HDL course in a real browser against a live
 * Piston: choose the course, open its first chapter and run the first example,
 * then in a chapter with a graded problem predict before running, run, change
 * the code and see the result change, answer the follow-up check, open the
 * chapter's Practice problem, get it graded, return to the textbook and move
 * on to the next chapter. Each course is walked on its own; one passing
 * language says nothing about the others.
 *
 * Requires Chrome and Piston (./bootstrap.sh); the harness builds and starts its
 * own app, pointed at PISTON_PUBLIC_URL / PISTON_GRADING_URL (default
 * localhost:2000). Run with `npm run test:e2e`. It is not a lab-* suite on
 * purpose: `npm test` is the production deploy gate, and a browser walk that
 * needs Chrome and an executor on that port does not belong in it.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

process.env.PISTON_PUBLIC_URL ??= "http://localhost:2000";
process.env.PISTON_GRADING_URL ??= process.env.PISTON_PUBLIC_URL;
// Each course is walked by a different learner. Behind one trusted proxy hop
// the app charges executions to the forwarded address, so the three walks get
// a budget each instead of sharing the 12-per-minute budget of one client.
process.env.TRUSTED_PROXY_HOPS = "1";

const ROOT = new URL("..", import.meta.url).pathname;
const SET_VALUE = `(el, value) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, value); el.dispatchEvent(new Event("input", { bubbles: true })); }`;
const RUN_MS = 420_000;

/** The chapter after `id` in the course's one table of contents. */
function nextChapter(language, id) {
  const ids = parse(readFileSync(join(ROOT, "learn", language, "course.yaml"), "utf-8")).parts.flatMap((part) => part.chapters);
  return ids[ids.indexOf(id) + 1];
}

/** The regex an example pins its run to, read the way lab-doc-examples reads it. */
function expected(key) {
  const [set, id] = key.split("#");
  const [language, name] = set.split("/");
  return parse(readFileSync(join(ROOT, "examples", language, name, id, "example.yaml"), "utf-8")).expect.stdout;
}

const FLOWS = [
  {
    language: "bsv",
    locale: "ko",
    first: { chapter: "a-module-and-its-interface", example: "bsv/modules-and-interfaces#first-rule" },
    loop: {
      chapter: "a-module-and-its-interface",
      predict: { id: "first-rule-lines", answer: "1" },
      example: "bsv/modules-and-interfaces#first-rule",
      edit: { select: "    $finish(0);", type: '    $display("still the same cycle");\n    $finish(0);' },
      changed: "Hello, BSV\\nstill the same cycle\\n",
      followUp: { id: "same-cycle-display", option: "Hello, BSV 다음에 still the same cycle" },
      problem: "modules-and-interfaces/value-method",
      fix: { select: "count + 1;", type: "count;" },
    },
  },
  {
    language: "verilog",
    locale: "en",
    first: { chapter: "module-and-ports", example: "verilog/module#half-adder" },
    loop: {
      chapter: "state-machines",
      predict: { id: "rise-count", answer: "3" },
      example: "verilog/waveform#rise-fsm",
      edit: { select: "HIGH:    next = level ? HIGH : LOW;", type: "HIGH:    next = level ? HIGH : HIGH;" },
      changed: "DONE rises=1",
      followUp: { id: "stuck-high-rises", option: "DONE rises=1" },
      problem: "state-machines/rise-fsm-repair",
      fix: { select: "level ? HIGH : HIGH", type: "level ? HIGH : LOW" },
    },
  },
  {
    language: "chisel",
    locale: "ko",
    first: { chapter: "module-io-and-connect", example: "chisel/introduction#generator" },
    loop: {
      chapter: "bool-uint-and-operators",
      predict: { id: "xor-row-one", answer: "ca" },
      example: "chisel/combinational-circuits#operators",
      edit: { select: "Cat(io.x(3, 0), io.x(7, 4))", type: "Cat(io.x(7, 4), io.x(3, 0))" },
      changed: "SIMULATE x=c5 [^\\n]*swap=c5",
      followUp: { id: "cat-order", option: "c5" },
      problem: "combinational-circuits/parity-frame",
      fix: { select: "io.frame := io.data", type: "io.frame := Cat(io.data.xorR, io.data)" },
    },
  },
];

const harness = createRenderedNext("learning-flow", { timeoutMs: 150_000 });
test.before(() => harness.start());
test.after(() => harness.close());

const hydrated = `(document.querySelector("[data-chapter-checkpoint] [data-learn-progress]")?.textContent ?? "").length > 0`;
const dialogText = `(document.querySelector("[role=dialog]")?.innerText ?? "")`;

/** Clicks the Run button of a chapter example and waits for the lab terminal to match `pattern`. */
async function runExample(id, pattern) {
  await harness.evaluate(`document.querySelector("#example-${id} button").click()`);
  await harness.waitFor(`new RegExp(${JSON.stringify(pattern)}).test(${dialogText})`, RUN_MS);
}

/** Selects `select` in the editor under `root` and types `text` over it, as a learner would. */
async function replaceInEditor(root, select, text) {
  const at = await harness.evaluate(`(() => {
    const content = document.querySelector(${JSON.stringify(`${root} .cm-content`)});
    const view = content.cmView?.view ?? content.cmTile?.view;
    const from = view.state.doc.toString().indexOf(${JSON.stringify(select)});
    if (from < 0) return -1;
    view.focus();
    view.dispatch({ selection: { anchor: from, head: from + ${select.length} } });
    return from;
  })()`);
  assert.ok(at >= 0, `the editor has no ${JSON.stringify(select)}`);
  await harness.send("Input.insertText", { text });
  await harness.waitFor(`document.querySelector(${JSON.stringify(`${root} .cm-content`)}).textContent.includes(${JSON.stringify(text.split("\n")[0].trim())})`);
}

async function answer(check, response) {
  const root = `[data-learn-check='${check.id}']`;
  await harness.waitFor(`document.querySelector("${root} input") !== null`);
  if (check.option) {
    await harness.evaluate(`[...document.querySelectorAll("${root} input[type=radio]")].find((input) => input.value === ${JSON.stringify(check.option)}).click()`);
  } else {
    await harness.evaluate(`(${SET_VALUE})(document.querySelector("${root} input"), ${JSON.stringify(response ?? check.answer)})`);
  }
  await harness.evaluate(`[...document.querySelectorAll("${root} button")].find((button) => !button.disabled).click()`);
  await harness.waitFor(`document.querySelector("${root} [role=status]").textContent.includes("✓")`);
}

for (const [index, flow] of FLOWS.entries()) {
  test(`${flow.language}: course, first chapter, predict, run, change, check, Practice, grade, back, next`, { timeout: 1_800_000 }, async () => {
    const { language, locale, first, loop } = flow;
    const base = `/learn/${locale}/${language}`;
    await harness.send("Network.enable");
    await harness.send("Network.setExtraHTTPHeaders", { headers: { "x-forwarded-for": `10.77.0.${index + 1}` } });

    // Choose the course and start it: the first chapter opens, and its first example runs.
    await harness.navigate(base, { width: 1280, locale, ready: `document.querySelector("[data-learn-start], [data-learn-continue]") !== null` });
    await harness.evaluate(`document.querySelector("[data-learn-start], [data-learn-continue]").click()`);
    await harness.waitFor(`location.pathname === ${JSON.stringify(`${base}/${first.chapter}`)} && ${hydrated}`);
    await runExample(first.example.split("#")[1], expected(first.example));

    // Predict, run, compare.
    await harness.navigate(`${base}/${loop.chapter}`, { width: 1280, locale, ready: hydrated });
    await answer(loop.predict);
    await runExample(loop.example.split("#")[1], expected(loop.example));

    // Change the code in the lab, run again, and see the result the follow-up check asks about.
    await replaceInEditor("[role=dialog]", loop.edit.select, loop.edit.type);
    await harness.evaluate(`[...document.querySelectorAll("[role=dialog] button")].find((button) => /run again|다시 실행/i.test(button.textContent)).click()`);
    await harness.waitFor(`new RegExp(${JSON.stringify(loop.changed)}).test(${dialogText})`, RUN_MS);
    await answer(loop.followUp);

    // The chapter's Practice problem: the starter fails its contract, the learner fixes it, grading passes.
    const problemPath = `/practice/${locale}/${language}/${loop.problem}`;
    await harness.waitFor(`document.querySelector('a[href^="${problemPath}"]') !== null`);
    await harness.evaluate(`document.querySelector('a[href^="${problemPath}"]').click()`);
    await harness.waitFor(`location.pathname === ${JSON.stringify(problemPath)} && document.querySelector("[data-practice-workspace] .cm-content")?.getAttribute("contenteditable") === "true"`, 60_000);
    await replaceInEditor("[data-practice-workspace]", loop.fix.select, loop.fix.type);
    await harness.evaluate(`[...document.querySelectorAll("[data-practice-workspace] [data-practice-toolbar] button")][1].click()`);
    await harness.waitFor(`document.querySelector("[data-practice-workspace] span[aria-live]")?.textContent.trim() === ${JSON.stringify(locale === "ko" ? "통과" : "Passed")}`, RUN_MS);

    // Back to the textbook at the problem's place, then on to the next chapter.
    await harness.evaluate(`document.querySelector('a[href^="${base}/${loop.chapter}#practice-"]').click()`);
    await harness.waitFor(`location.pathname === ${JSON.stringify(`${base}/${loop.chapter}`)} && document.querySelector("[data-chapter-next]") !== null`, 60_000);
    await harness.evaluate(`document.querySelector("[data-chapter-next]").click()`);
    await harness.waitFor(`location.pathname === ${JSON.stringify(`${base}/${nextChapter(language, loop.chapter)}`)}`, 60_000);
  });
}
