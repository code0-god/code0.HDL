import assert from "node:assert/strict";
import { test } from "node:test";

const { migratedLearnStorage } = await import("../lib/learn-storage.ts");

const legacy = {
  fundamentals: { "f02-logic-and-truth-tables": "logic-and-truth-tables", "f05-state-and-registers": "state-and-registers" },
  verilog: { "01-module-and-ports": "module-and-ports", "05-registers-and-nonblocking": "registers-and-nonblocking" },
  chisel: { "08-child-modules-and-bundles": "child-modules-and-generators" },
};
const chapters = {
  fundamentals: ["logic-and-truth-tables", "state-and-registers"],
  verilog: ["module-and-ports", "registers-and-nonblocking"],
  chisel: ["bundles-and-vecs", "child-modules-and-generators"],
};
const v1 = {
  checks: {
    "fundamentals/f02-logic-and-truth-tables": { "xor-10": { correct: true, attempts: 2 }, "rows-3": { correct: false, attempts: 1 } },
    "verilog/05-registers-and-nonblocking": { "first-x": { correct: true, attempts: 1 } },
    "chisel/08-child-modules-and-bundles": { "mux4-wiring": { correct: true, attempts: 3 } },
    "bsv/99-removed-lesson": { "gone": { correct: true, attempts: 1 } },
  },
  visited: { fundamentals: "f05-state-and-registers", verilog: "01-module-and-ports", bsv: "99-removed-lesson" },
};

test("v1 lesson records move to their chapters and unknown lessons are left out", () => {
  const out = migratedLearnStorage(v1, { checks: {}, visited: {} }, legacy, chapters);
  assert.deepEqual(Object.keys(out.checks).sort(), ["chisel/child-modules-and-generators", "fundamentals/logic-and-truth-tables", "verilog/registers-and-nonblocking"]);
  assert.deepEqual(out.checks["fundamentals/logic-and-truth-tables"], { "xor-10": { correct: true, attempts: 2 }, "rows-3": { correct: false, attempts: 1 } });
  assert.deepEqual(out.visited, { fundamentals: "state-and-registers", verilog: "module-and-ports" });
});

test("v2 records win and a correct answer is never downgraded; the migration is idempotent", () => {
  const v2 = {
    checks: { "fundamentals/logic-and-truth-tables": { "rows-3": { correct: true, attempts: 2 } } },
    visited: { verilog: "registers-and-nonblocking" },
  };
  const once = migratedLearnStorage(v1, v2, legacy, chapters);
  assert.deepEqual(once.checks["fundamentals/logic-and-truth-tables"], { "xor-10": { correct: true, attempts: 2 }, "rows-3": { correct: true, attempts: 2 } });
  assert.equal(once.visited.verilog, "registers-and-nonblocking");
  const twice = migratedLearnStorage(v1, once, legacy, chapters);
  assert.deepEqual(twice, once);
});

test("two lessons merged into one chapter keep every check without counting one twice", () => {
  const merged = migratedLearnStorage(
    { checks: { "chisel/08-child-modules-and-bundles": { a: { correct: true, attempts: 1 } }, "chisel/child-modules-and-generators": { a: { correct: false, attempts: 2 }, b: { correct: true, attempts: 1 } } }, visited: {} },
    { checks: {}, visited: {} },
    legacy,
    chapters
  );
  assert.deepEqual(merged.checks["chisel/child-modules-and-generators"], { a: { correct: true, attempts: 2 }, b: { correct: true, attempts: 1 } });
});
