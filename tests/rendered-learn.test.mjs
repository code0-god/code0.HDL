/**
 * The chapter pages in a real browser: every chapter of every course renders in
 * both locales without horizontal overflow at 320px, the concept labs react to
 * operation (a toggle changes the output, an edge grows the state table), a
 * check judges an answer and remembers a correct one, a prediction table names
 * its first mismatch, and all of it works from the keyboard. Light and dark.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse } from "yaml";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const COURSES = ["fundamentals", "verilog", "bsv", "chisel"];
const WIDTHS = [320, 375, 768, 1024, 1440];
const SET_VALUE = `(el, value) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, value); el.dispatchEvent(new Event("input", { bubbles: true })); }`;

/** The course's chapters, in the one order course.yaml states. */
function chapters(course) {
  const path = join(ROOT, "learn", course, "course.yaml");
  if (!existsSync(path)) return [];
  return parse(readFileSync(path, "utf8")).parts.flatMap((part) => part.chapters);
}

const harness = createRenderedNext("learn", { timeoutMs: 150_000 });
test.before(() => harness.start());
test.after(() => harness.close());

const overflow = () => harness.evaluate(`document.documentElement.scrollWidth > document.documentElement.clientWidth`);
const theme = (dark) => harness.evaluate(`(document.documentElement.classList.toggle("dark", ${dark}), localStorage.setItem("theme", ${dark ? '"dark"' : '"light"'}), true)`);

test("every chapter renders in both locales without horizontal overflow at 320px", { timeout: 900_000 }, async () => {
  const seen = [];
  for (const course of COURSES) {
    const ids = chapters(course);
    for (const locale of ["ko", "en"]) {
      if (ids.length === 0) continue;
      // The course offers Start or, once a chapter of it was opened (this loop opens them all), Continue.
      await harness.navigate(`/learn/${locale}/${course}`, { width: 320, locale, ready: `document.querySelector("[data-learn-start], [data-learn-continue]") !== null` });
      assert.equal(await overflow(), false, `${locale}/${course} index overflows at 320`);
      assert.equal(await harness.evaluate(`document.querySelectorAll("[data-learn-chapter]").length`), ids.length);
      for (const id of ids) {
        await harness.navigate(`/learn/${locale}/${course}/${id}`, { width: 320, locale, ready: `document.querySelector("[data-chapter-checkpoint]") !== null` });
        assert.equal(await overflow(), false, `${locale}/${course}/${id} overflows at 320`);
        assert.equal(await harness.evaluate(`document.querySelector("[data-chapter-header] h1") !== null && document.querySelector("article h2") !== null`), true, `${locale}/${course}/${id} has no heading`);
        assert.equal(await harness.evaluate(`document.body.textContent.includes("Functions cannot be passed")`), false);
        seen.push(`${locale}/${course}/${id}`);
      }
    }
  }
  assert.ok(seen.length >= 3, "the exemplar chapters exist");
});

test("concept labs react to operation and keyboard, at every width and in both themes", { timeout: 600_000 }, async () => {
  for (const [index, width] of WIDTHS.entries()) {
    const dark = index % 2 === 1;
    await harness.navigate("/learn/ko/fundamentals/logic-and-truth-tables", { width, locale: "ko", ready: `document.querySelector("[data-learn-lab='and']") !== null` });
    await theme(dark);
    assert.equal(await overflow(), false, `the logic chapter overflows at ${width}`);
    const lab = "[data-learn-lab='and']";
    assert.equal(await harness.evaluate(`document.querySelector("${lab} [data-output='y']").textContent`), "0");
    // Pointer: a toggle flips its bit and the output follows the truth table.
    await harness.evaluate(`document.querySelector("${lab} button[aria-pressed]").click()`);
    assert.equal(await harness.evaluate(`document.querySelector("${lab} button[aria-pressed]").getAttribute("aria-pressed")`), "true");
    assert.equal(await harness.evaluate(`document.querySelector("${lab} [data-output='y']").textContent`), "0");
    // Keyboard: focus the second toggle and press Space.
    await harness.evaluate(`document.querySelectorAll("${lab} button[aria-pressed]")[1].focus()`);
    await harness.key(" ");
    assert.equal(await harness.evaluate(`document.querySelector("${lab} [data-output='y']").textContent`), "1", `AND(1,1) at ${width}`);
    assert.equal(await harness.evaluate(`document.querySelector("${lab} tr[aria-current='true']").textContent.includes("현재 입력")`), true, "current row is marked by text, not only colour");
    // The lab fits the viewport.
    const box = await harness.evaluate(`(() => { const r = document.querySelector("${lab}").getBoundingClientRect(); return { left: r.left, right: r.right, vw: document.documentElement.clientWidth }; })()`);
    assert.ok(box.left >= 0 && box.right <= box.vw + 1, `lab exceeds the viewport at ${width}: ${JSON.stringify(box)}`);
    // Toggles are at least 44px tall.
    const height = await harness.evaluate(`document.querySelector("${lab} button[aria-pressed]").getBoundingClientRect().height`);
    assert.ok(height >= 44, `toggle height ${height} at ${width}`);
  }
});

test("a check judges the answer, explains after a correct one, and remembers it", { timeout: 300_000 }, async () => {
  // The check's input is in the server HTML before React hydrates it; wait for the progress line, which
  // only client code fills in, so typing and Enter reach a live component.
  await harness.navigate("/learn/en/fundamentals/logic-and-truth-tables", { width: 768, locale: "en", ready: `document.querySelector("[data-learn-check='xor-10']") !== null && (document.querySelector("[data-chapter-checkpoint] [data-learn-progress]")?.textContent ?? "").length > 0` });
  await harness.evaluate(`localStorage.removeItem("code0hdl:learn-checks:v2")`);
  const check = "[data-learn-check='xor-10']";
  const status = () => harness.evaluate(`document.querySelector("${check} [role=status]").textContent`);
  await harness.waitFor(`document.querySelector("${check} input") !== null`);
  await harness.evaluate(`(${SET_VALUE})(document.querySelector("${check} input"), "0")`);
  await harness.evaluate(`document.querySelector("${check} input").focus()`);
  await harness.key("Enter");
  await harness.waitFor(`document.querySelector("${check} [role=status]").textContent.includes("Not yet")`);
  assert.equal(await harness.evaluate(`document.querySelector("${check}").textContent.includes("XOR is 1 when the inputs differ")`), false, "explanation stays hidden after a wrong answer");
  await harness.evaluate(`[...document.querySelectorAll("${check} button")].find((b) => b.textContent.includes("Try again")).click()`);
  await harness.evaluate(`(${SET_VALUE})(document.querySelector("${check} input"), " 1 ")`);
  await harness.evaluate(`[...document.querySelectorAll("${check} button")].find((b) => b.textContent.includes("Check the answer")).click()`);
  await harness.waitFor(`document.querySelector("${check} [role=status]").textContent.includes("Correct")`);
  assert.equal(await harness.evaluate(`document.querySelector("${check}").textContent.includes("XOR is 1 when the inputs differ")`), true);
  const stored = JSON.parse(await harness.evaluate(`localStorage.getItem("code0hdl:learn-checks:v2")`));
  assert.deepEqual(stored["fundamentals/logic-and-truth-tables"]["xor-10"], { correct: true, attempts: 2 });
  await harness.waitFor(`document.querySelector("[data-chapter-checkpoint] [data-learn-progress]").textContent.includes("1 of")`);
  // A multiple-choice check, by keyboard: arrow to the right option, then the button.
  const choice = "[data-learn-check='choose-xnor']";
  await harness.waitFor(`document.querySelector("${choice} input[type=radio]") !== null`);
  await harness.evaluate(`document.querySelector("${choice} input[type=radio]").focus()`);
  await harness.key("ArrowDown"); await harness.key("ArrowDown"); await harness.key("ArrowDown");
  assert.equal(await harness.evaluate(`document.querySelector("${choice} input[type=radio]:checked")?.value`), "XNOR");
  await harness.evaluate(`[...document.querySelectorAll("${choice} button")].find((b) => b.textContent.includes("Check the answer")).click()`);
  await harness.waitFor(`document.querySelector("${choice} [role=status]").textContent.includes("Correct")`);
  assert.equal(await status(), "✓ Correct.");
  // Practice progress keys are untouched by chapter activity.
  assert.equal(await harness.evaluate(`localStorage.getItem("code0hdl:practice-progress:v1")`), null);
});

test("the step lab grows its state table per edge and the prediction table names the first mismatch", { timeout: 300_000 }, async () => {
  await harness.navigate("/learn/en/fundamentals/state-and-registers", { width: 1024, locale: "en", ready: `document.querySelector("[data-learn-step='dff']") !== null` });
  const step = "[data-learn-step='dff']";
  await harness.evaluate(`document.querySelector("${step} button[aria-pressed]").click()`);
  await harness.evaluate(`document.querySelector("${step} [data-learn-edge]").focus()`);
  await harness.key(" ");
  await harness.waitFor(`document.querySelectorAll("${step} tbody tr").length === 1`);
  await harness.evaluate(`document.querySelector("${step} button[aria-pressed]").click()`);
  await harness.evaluate(`document.querySelector("${step} [data-learn-edge]").click()`);
  await harness.waitFor(`document.querySelectorAll("${step} tbody tr").length === 2`);
  const rows = await harness.evaluate(`[...document.querySelectorAll("${step} tbody tr")].map((r) => [...r.querySelectorAll("td")].map((c) => c.textContent))`);
  assert.deepEqual(rows, [["0", "1", "0", "1"], ["1", "0", "1", "0"]], "cycle, d sampled, q before, q after");
  assert.equal(await harness.evaluate(`document.querySelector("${step} [role=status]").textContent`), "2 edges applied");

  const predict = "[data-learn-predict='dff-table']";
  const inputs = await harness.evaluate(`document.querySelectorAll("${predict} tbody input").length`);
  assert.equal(inputs, 6);
  await harness.evaluate(`(() => { const set = ${SET_VALUE}; const values = ["1", "1", "1", "1", "0", "0"]; [...document.querySelectorAll("${predict} tbody input")].forEach((el, i) => set(el, values[i])); return true; })()`);
  await harness.evaluate(`[...document.querySelectorAll("${predict} button")].find((b) => b.textContent.includes("Compare")).click()`);
  await harness.waitFor(`document.querySelector("${predict} [role=status]").textContent.includes("mismatch")`);
  assert.match(await harness.evaluate(`document.querySelector("${predict} [role=status]").textContent`), /First mismatch at cycle 2, column q: the model has 0, you wrote 1/);
  await harness.evaluate(`[...document.querySelectorAll("${predict} button")].find((b) => b.textContent.includes("Show the model")).click()`);
  await harness.waitFor(`document.querySelectorAll("${predict} thead th").length === 4`);
  const stored = JSON.parse(await harness.evaluate(`localStorage.getItem("code0hdl:learn-checks:v2")`));
  assert.deepEqual(stored["fundamentals/state-and-registers"]["dff-table"], { correct: false, attempts: 1 });
});

test("the course page offers to continue at the last chapter, and the locale switch keeps the chapter", { timeout: 300_000 }, async () => {
  await harness.navigate("/learn/ko/fundamentals/state-and-registers", { width: 1440, locale: "ko", ready: `document.querySelector("[data-chapter-checkpoint] [data-learn-progress]") !== null` });
  assert.equal(await harness.evaluate(`JSON.parse(localStorage.getItem("code0hdl:learn-visited:v2")).fundamentals`), "state-and-registers");
  await harness.navigate("/learn/ko/fundamentals", { width: 1440, locale: "ko", ready: `document.querySelector("[data-learn-continue]") !== null` });
  assert.match(await harness.evaluate(`document.querySelector("[data-learn-continue]").getAttribute("href")`), /\/learn\/ko\/fundamentals\/state-and-registers$/);
  assert.equal(await harness.evaluate(`document.querySelector("[data-learn-start]") === null`), true, "Start and Continue are never offered together");
  assert.equal(await harness.evaluate(`document.querySelector("header nav[aria-label] a[aria-current='location']")?.textContent`), "학습");
  await harness.navigate("/learn/ko/fundamentals/logic-and-truth-tables", { width: 1440, locale: "ko", ready: `document.querySelector("[data-chapter-checkpoint]") !== null` });
  const englishTitle = parse(readFileSync(join(ROOT, "learn/fundamentals/logic-and-truth-tables/chapter.yaml"), "utf8")).title.en;
  await Promise.all([
    harness.waitFor(`document.querySelector("header .chrome-menu") !== null`),
    harness.evaluate(`document.querySelector("header button[aria-haspopup]").click()`),
  ]);
  // History changes before the chapter render and the header's lang effect.
  await Promise.all([
    harness.waitFor(`location.pathname === "/learn/en/fundamentals/logic-and-truth-tables"
      && document.documentElement.lang === "en"
      && document.querySelector("[data-chapter-header] h1")?.textContent.includes(${JSON.stringify(englishTitle)})`),
    harness.evaluate(`[...document.querySelectorAll("header .chrome-menu button")].find((b) => b.textContent.includes("English")).click()`),
  ]);
  assert.equal(await harness.evaluate(`document.documentElement.lang`), "en");
  assert.equal(await harness.evaluate(`document.querySelector("[data-chapter-header] h1")?.textContent.includes(${JSON.stringify(englishTitle)})`), true);
});

test("same-named examples render their own source and keep the original anchor", { timeout: 300_000 }, async () => {
  for (const locale of ["en", "ko"]) {
    await harness.navigate(`/learn/${locale}/bsv/typeclasses-and-provisos`, {
      width: 375,
      locale,
      ready: `document.querySelector("#example-width-proviso") !== null`,
    });
    assert.equal(await harness.evaluate(`document.querySelector("#example-width-proviso").textContent.includes("pad0101")`), true);
    assert.equal(await harness.evaluate(`document.querySelector("#example-typeclasses-and-provisos-width-proviso").textContent.includes("appendTag")`), true);
    assert.equal(await harness.evaluate(`document.querySelectorAll("#example-width-proviso").length`), 1);
    assert.equal(await overflow(), false);
  }
});

test("Korean navigation keeps identifiers whole and prose keeps word boundaries", { timeout: 300_000 }, async () => {
  await harness.navigate("/learn/ko/bsv", { width: 1440, locale: "ko", ready: `document.querySelector("[data-learn-chapter]") !== null` });
  await harness.evaluate(`localStorage.setItem("code0hdl:learn-toc:v1", "open")`);
  for (const [path, selector, ready] of [
    ["/learn/ko/bsv/typeclasses-and-provisos", "[data-chapter-toc] [data-toc-chapter] > span:last-child", `document.querySelector("[data-chapter-toc] [data-toc-chapter]") !== null`],
    ["/practice/ko/chisel/data-types/carry-adder", "aside nav h3", `document.querySelector("[data-practice-workspace] .cm-content") !== null`],
  ]) {
    await harness.navigate(path, { width: 1440, locale: "ko", ready });
    const words = await harness.evaluate(`(async () => {
      await document.fonts.ready;
      const canvas = document.createElement("canvas").getContext("2d");
      const broken = [];
      let checked = 0;
      for (const element of document.querySelectorAll(${JSON.stringify(selector)})) {
        const style = getComputedStyle(element);
        const room = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        canvas.font = style.font;
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          for (const match of node.data.matchAll(/[A-Za-z][A-Za-z0-9_]{5,}/g)) {
            if (canvas.measureText(match[0]).width > room) continue;
            const range = document.createRange();
            range.setStart(node, match.index);
            range.setEnd(node, match.index + match[0].length);
            const lines = new Set([...range.getClientRects()].filter(rect => rect.width).map(rect => Math.round(rect.top)));
            if (lines.size > 1) broken.push(match[0]);
            checked++;
          }
        }
      }
      return { checked, broken };
    })()`);
    assert.ok(words.checked > 0, `${path}: no identifiers measured`);
    assert.deepEqual(words.broken, [], `${path}: a fitting identifier broke across lines`);
    assert.equal(await overflow(), false);
  }
  await harness.navigate("/ko/licenses", { width: 375, locale: "ko", ready: `document.querySelector("article p") !== null` });
  assert.equal(await harness.evaluate(`getComputedStyle(document.querySelector("article")).wordBreak`), "keep-all");
  assert.equal(await overflow(), false);

  await harness.navigate("/learn/ko/bsv/typeclasses-and-provisos", { width: 375, locale: "ko", ready: `(document.querySelector("[data-chapter-checkpoint] [data-learn-progress]")?.textContent ?? "").length > 0` });
  await harness.evaluate(`document.querySelector("#example-width-proviso button").click()`);
  await harness.waitFor(`document.querySelector("[role=dialog] .cm-content") !== null && document.querySelector("[role=dialog] > div:first-child button")?.disabled === false`);
  await harness.evaluate(`(() => {
    document.querySelector("[role=dialog] .cm-content").focus();
    document.execCommand("insertText", false, "// temporary browser draft\\n");
  })()`);
  await harness.waitFor(`document.querySelectorAll("[role=dialog] > div:first-child > span").length === 5`);
  await harness.evaluate(`document.querySelector("[role=dialog] > div:first-child button[aria-label]").click()`);
  await harness.waitFor(`document.querySelector("[role=dialog]") === null`);
  await harness.evaluate(`document.querySelector("#example-typeclasses-and-provisos-width-proviso button").click()`);
  await harness.waitFor(`document.querySelector("[role=dialog] > div:nth-child(2) > span") !== null`);
  assert.equal(await harness.evaluate(`getComputedStyle(document.querySelector("[role=dialog] > div:nth-child(2) > span")).wordBreak`), "keep-all");
  assert.equal(await overflow(), false);
});
