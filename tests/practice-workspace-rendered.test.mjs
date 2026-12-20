import assert from "node:assert/strict";
import { after, before, test } from "node:test";

import { createRenderedNext } from "./helpers/rendered-next.mjs";

const FIRST = "first-steps/intro-counter";
const SECOND = "first-steps/guarded-counter";
const harness = createRenderedNext("practice-workspace");
const evaluate = (expression) => harness.evaluate(expression);
const waitFor = (expression) => harness.waitFor(expression);
let navigation = 0;

async function detail(id = FIRST, width = 1280) {
  navigation += 1;
  await harness.navigate(`/practice/en/bsv/${id}?qa=${navigation}`, {
    width,
    ready: `document.querySelector("[data-practice-workspace]") !== null && document.querySelector(".cm-content")?.getAttribute("contenteditable") === "true"`,
  });
}

async function editSource(text = " ") {
  await evaluate(`(() => {
    const editor = document.querySelector(".cm-content");
    editor.focus();
    editor.cmTile.root.view.dispatch({ selection: { anchor: "package Main;".length } });
  })()`);
  await harness.send("Input.insertText", { text });
  await waitFor(`localStorage.getItem("code0hdl:practice-drafts:v1") !== null`);
}

before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

test("desktop split supports keyboard and pointer resize without pointer focus leakage", async () => {
  // Given
  await detail();
  await evaluate(`document.querySelector('[data-width-resize="practice"]').focus()`);

  // When
  await harness.key("ArrowRight");
  await waitFor(`document.querySelector('[data-width-resize="practice"]').getAttribute("aria-valuenow") === "42"`);
  const handle = await evaluate(`(() => {
    const node = document.querySelector('[data-width-resize="practice"]');
    const box = node.getBoundingClientRect();
    window.__practicePointerResized = new Promise((resolve, reject) => {
      const observer = new MutationObserver(() => {
        if (Number(node.getAttribute('aria-valuenow')) <= 42) return;
        observer.disconnect(); clearTimeout(timer); resolve(true);
      });
      const timer = setTimeout(() => { observer.disconnect(); reject(new Error('pointer resize signal timed out')); }, 5000);
      observer.observe(node, { attributes: true, attributeFilter: ['aria-valuenow'] });
    });
    return { x: box.x + box.width / 2, y: box.y + 120 };
  })()`);
  await harness.mouse({ type: "mousePressed", x: handle.x, y: handle.y, button: "left", buttons: 1, clickCount: 1 });
  await harness.mouse({ type: "mouseMoved", x: handle.x + 100, y: handle.y, button: "left", buttons: 1 });
  await evaluate(`window.__practicePointerResized`);
  await harness.mouse({ type: "mouseReleased", x: handle.x + 100, y: handle.y, button: "left", buttons: 0, clickCount: 1 });
  const pointerState = await evaluate(`(() => { const node = document.querySelector('[data-width-resize="practice"]'); return { value: Number(node.getAttribute('aria-valuenow')), focused: document.activeElement === node, stored: Number(sessionStorage.getItem('code0hdl:practice-split-percent:v1')) }; })()`);

  // Then
  assert.ok(pointerState.value > 42);
  assert.ok(Math.abs(pointerState.value - pointerState.stored) < 1);
  assert.equal(pointerState.focused, false);

  await detail(SECOND);
  assert.equal(await evaluate(`Number(document.querySelector('[data-width-resize="practice"]').getAttribute('aria-valuenow'))`), Math.round(pointerState.stored));
});

test("Run keeps the editor writable while Submit reactively locks it", async () => {
  // Given Run is pending
  await detail();
  await evaluate(`window.fetch = () => new Promise(() => {})`);

  // When
  await evaluate(`document.querySelector('[data-practice-toolbar]').querySelectorAll('button')[0].click()`);
  await waitFor(`document.querySelector('[data-practice-workspace]').getAttribute('aria-busy') === "true"`);

  // Then
  assert.equal(await evaluate(`document.querySelector('.cm-content').getAttribute('contenteditable')`), "true");

  // Given Submit is pending with an edited source
  await detail();
  await editSource();
  const expectedSource = await evaluate(`JSON.parse(localStorage.getItem("code0hdl:practice-drafts:v1"))[${JSON.stringify(FIRST)}]`);
  await evaluate(`(() => {
    const initial = document.querySelector('.cm-content');
    const expected = ${JSON.stringify(expectedSource)};
    const stateOf = (editor) => editor?.cmTile?.root?.view?.state;
    window.__practiceEditorLocked = new Promise((resolve, reject) => {
      const read = () => {
        const current = document.querySelector('.cm-content');
        const state = stateOf(current);
        if (current === initial || state?.readOnly !== true) return;
        if (state.doc.toString() !== expected) return;
        observer.disconnect(); clearTimeout(timer); resolve(true);
      };
      const observer = new MutationObserver(read);
      const timer = setTimeout(() => {
        observer.disconnect(); reject(new Error('fully initialized read-only editor signal timed out'));
      }, 5000);
      observer.observe(initial.parentElement.parentElement, {
        attributes: true, childList: true, subtree: true, characterData: true,
      });
      read();
    });
    window.fetch = () => new Promise(() => {});
  })()`);

  // When
  await evaluate(`document.querySelector('[data-practice-toolbar]').querySelectorAll('button')[1].click()`);
  await evaluate(`window.__practiceEditorLocked`);

  // Then
  const locked = await evaluate(`(() => {
    const editor = document.querySelector('.cm-content');
    editor.focus();
    window.__practiceLockedEditor = editor;
    return {
      source: editor.cmTile.root.view.state.doc.toString(),
      readOnly: editor.cmTile.root.view.state.readOnly,
      focused: document.activeElement === editor,
    };
  })()`);
  assert.deepEqual({ source: locked.source, readOnly: locked.readOnly, focused: locked.focused }, {
    source: expectedSource, readOnly: true, focused: true,
  });
  await harness.send("Input.insertText", { text: "blocked" });
  assert.deepEqual(await evaluate(`(() => {
    const editor = document.querySelector('.cm-content');
    return {
      sameEditor: editor === window.__practiceLockedEditor,
      source: editor.cmTile.root.view.state.doc.toString(),
      readOnly: editor.cmTile.root.view.state.readOnly,
      focused: document.activeElement === editor,
    };
  })()`), { sameEditor: true, source: expectedSource, readOnly: true, focused: true });
});

test("unchanged Submit records one failed attempt and opens observable test feedback", async () => {
  // Given
  await detail();
  await evaluate(`localStorage.clear()`);
  await detail();

  // When
  await evaluate(`document.querySelector('[data-practice-toolbar]').querySelectorAll('button')[1].click()`);
  await waitFor(`document.querySelector('[role="tabpanel"]') !== null && localStorage.getItem("code0hdl:practice-progress:v1") !== null`);
  const state = await evaluate(`(() => {
    const progress = JSON.parse(localStorage.getItem('code0hdl:practice-progress:v1'))[${JSON.stringify(FIRST)}];
    const tabs = [...document.querySelectorAll('[role="tab"]')];
    const panel = document.querySelector('[role="tabpanel"]');
    return { progress, selected: tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'), panelText: panel.textContent.trim() };
  })()`);

  // Then
  assert.deepEqual(state.progress, { status: "attempted", attempts: 1 });
  assert.equal(state.selected, 0);
  assert.notEqual(state.panelText, "");
});

test("result panel owns scrolling and tabs use roving keyboard focus", async () => {
  // Given
  await detail();
  await editSource();
  const longOutput = Array.from({ length: 100 }, (_, index) => `line-${index}`).join("\\n");
  await evaluate(`(() => {
    const nativeFetch = window.fetch;
    window.fetch = async (input, options) => {
      const response = await nativeFetch(input, options);
      if (!String(input).endsWith("/expected.json")) return response;
      const expected = await response.json();
      for (const feedback of expected.feedback) feedback.message = ${JSON.stringify(longOutput)};
      return Response.json(expected);
    };
  })()`);
  await evaluate(`document.querySelector('[data-practice-toolbar]').querySelectorAll('button')[1].click()`);
  await waitFor(`document.querySelector('[data-practice-workspace]').getAttribute('aria-busy') === "false" && document.querySelector('[role="tabpanel"]')?.scrollHeight > document.querySelector('[role="tabpanel"]')?.clientHeight`);

  // When
  const scrollState = await evaluate(`(() => { const panel = document.querySelector('[role="tabpanel"]'); panel.scrollTop = 200; return { overflowY: getComputedStyle(panel).overflowY, scrolled: panel.scrollTop > 0 }; })()`);
  await evaluate(`document.querySelector('[role="tab"][aria-selected="true"]').focus()`);
  await harness.key("ArrowRight");
  await waitFor(`document.querySelectorAll('[role="tab"]')[1].getAttribute('aria-selected') === "true"`);
  await harness.key("End");
  const state = await evaluate(`(() => {
    const panel = document.querySelector('[role="tabpanel"]'); const tabs = [...document.querySelectorAll('[role="tab"]')];
    return {
      selected: tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'),
      focused: tabs.indexOf(document.activeElement),
      tabStops: tabs.filter((tab) => tab.tabIndex === 0).length,
      labelledBy: panel.getAttribute('aria-labelledby'),
    };
  })()`);

  // Then
  assert.deepEqual(scrollState, { overflowY: "auto", scrolled: true });
  assert.deepEqual([state.selected, state.focused, state.tabStops], [1, 1, 1]);
  assert.equal(state.labelledBy, "practice-tab-output");
});

test("shared waveform controls expose pressed state, keyboard focus, and responsive trace width", async () => {
  for (const locale of ["en", "ko"]) {
    // Given a reader who chose an HDL earlier, so the home demo opens on its waveform
    await harness.send("Network.setCookie", { name: "hdl", value: "bsv", url: `http://127.0.0.1:${harness.state.port}` });
    await harness.navigate("/", {
      locale,
      width: 375,
      ready: `document.querySelector("#home-demo-waveform-tab") !== null`,
    });
    // At this width the panes are tabs and the source opens first.
    await evaluate(`document.querySelector("#home-demo-waveform-tab").click()`);
    await waitFor(`document.querySelector("#home-demo-result svg") !== null && document.querySelector("#home-demo-result [aria-pressed]") !== null`);

    // When
    await waitFor(`(() => { const plot = document.querySelector('#home-demo-result svg'); return plot.getBoundingClientRect().width <= plot.parentElement.getBoundingClientRect().width + 1; })()`);
    const before = await evaluate(`(() => { const result = document.querySelector('#home-demo-result'); const pressed = [...result.querySelectorAll('[aria-pressed]')]; const plot = result.querySelector('svg'); return { values: pressed.map((node) => node.getAttribute('aria-pressed')), names: pressed.map((node) => node.getAttribute('aria-label') || node.textContent.trim()), bounded: plot.getBoundingClientRect().width <= plot.parentElement.getBoundingClientRect().width + 1, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth }; })()`);
    await evaluate(`document.querySelector('#home-demo-result [aria-pressed]').click()`);
    const after = await evaluate(`document.querySelector('#home-demo-result [aria-pressed]').getAttribute('aria-pressed')`);
    await evaluate(`document.querySelector('#home-demo-result [aria-pressed]').focus()`);
    const waveformFocused = await evaluate(`document.activeElement === document.querySelector('#home-demo-result [aria-pressed]')`);
    await evaluate(`document.querySelector('#home-demo-views [role="tab"][aria-selected="true"]').focus()`);
    await harness.key("ArrowRight");
    const tabs = await evaluate(`(() => { const nodes = [...document.querySelectorAll('#home-demo-views [role="tab"]')]; return { selected: nodes.findIndex((node) => node.getAttribute('aria-selected') === 'true'), focused: nodes.indexOf(document.activeElement), tabStops: nodes.filter((node) => node.tabIndex === 0).length }; })()`);

    // Then
    assert.ok(before.values.length >= 1);
    assert.equal(before.names.every(Boolean), true);
    assert.equal(after, before.values[0] === "true" ? "false" : "true");
    assert.equal(waveformFocused, true);
    // Tabs run source, waveform, output here; ArrowRight from waveform lands on output.
    assert.deepEqual(tabs, { selected: 2, focused: 2, tabStops: 1 });
    assert.equal(before.bounded, true);
    assert.equal(before.overflow, false);
  }
});

test("reduced-motion preference stops pending terminal animation", async () => {
  // Given
  await harness.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await detail();
  await evaluate(`window.fetch = () => new Promise(() => {})`);

  // When
  await evaluate(`document.querySelector('[data-practice-toolbar]').querySelectorAll('button')[0].click()`);
  await waitFor(`document.querySelector('[role="tabpanel"] .rounded-full') !== null`);

  // Then
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('[role="tabpanel"] .rounded-full')).animationName`), "none");
  await harness.send("Emulation.setEmulatedMedia", { features: [] });
});
