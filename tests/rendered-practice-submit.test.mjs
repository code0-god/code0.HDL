import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createRenderedNext } from "./helpers/rendered-next.mjs";

const harness = createRenderedNext("practice-submit-stop");
before(() => harness.start(), { timeout: 60_000 });
after(() => harness.close());

for (const [language, id] of [["verilog", "basic-syntax/nibble-swap"], ["bsv", "first-steps/intro-counter"]]) {
  test(`${language} Submit exposes Stop and aborts without recording a solved attempt`, async () => {
    await harness.navigate(`/practice/en/${language}/${id}`, {
      ready: 'document.querySelector("#practice-workspace .cm-content") !== null',
    });
    await harness.evaluate(`(() => {
      const nativeFetch = window.fetch;
      window.__gradeCalls = 0;
      window.fetch = (input, init) => {
        if (String(input).endsWith("/expected.json")) window.__gradeCalls++;
        return nativeFetch(input, init);
      };
      window.__workerPosted = new Promise(resolve => { window.__workerReady = resolve; });
      window.Worker = class {
        terminated = 0;
        postMessage() {
          window.__activeWorker = this;
          this.onmessage({data:{type:"phase",phase:"compiling"}});
          window.__workerReady();
        }
        terminate() { this.terminated++; }
      };
      localStorage.removeItem("code0hdl:practice-progress:v1");
    })()`);
    await harness.evaluate(`document.querySelector("[data-practice-toolbar]").querySelectorAll("button")[1].click()`);
    await harness.evaluate("window.__workerPosted");
    await harness.waitFor('document.querySelector("#practice-workspace").getAttribute("aria-busy") === "true"');

    await harness.evaluate(`document.querySelector("[data-practice-toolbar]").querySelectorAll("button")[0].click()`);
    await harness.waitFor('document.querySelector("#practice-workspace").getAttribute("aria-busy") === "false" && document.querySelector("#practice-workspace .cm-content")?.getAttribute("contenteditable") === "true"');

    const stopped = await harness.evaluate(`({
      terminated: window.__activeWorker.terminated,
      requests: window.__gradeCalls,
      progress: localStorage.getItem("code0hdl:practice-progress:v1"),
      editable: document.querySelector("#practice-workspace .cm-content")?.getAttribute("contenteditable")
    })`);
    assert.deepEqual(stopped, { terminated: 1, requests: 0, progress: null, editable: "true" });
  });
}
