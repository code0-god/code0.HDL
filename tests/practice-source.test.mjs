import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  sanitizePracticeSource,
  stripSynthesisExcludedVerilog,
} from "../lib/practice-source.ts";

const FSM_STARTER_PATH =
  "practice/bsv/finite-state-machines/ordered-steps/starter/Main.bsv";
const FSM_STARTER = readFileSync(FSM_STARTER_PATH, "utf8");
const PACKAGE_STARTER_PATH =
  "practice/bsv/packages/package-value/starter/Main.bsv";
const PACKAGE_STARTER = readFileSync(PACKAGE_STARTER_PATH, "utf8");

test("starter-owned imports remain valid in submitted Practice source", () => {
  assert.deepEqual(sanitizePracticeSource(FSM_STARTER, FSM_STARTER), {
    source: FSM_STARTER,
  });
});

test("submitted Practice source cannot add or change imports", () => {
  const addedImport = FSM_STARTER.replace(
    "import StmtFSM::*;",
    "import StmtFSM::*;\nimport Vector::*;"
  );
  const changedImport = FSM_STARTER.replace("import StmtFSM::*;", "import Vector::*;");

  assert.equal(sanitizePracticeSource(addedImport, FSM_STARTER), null);
  assert.equal(sanitizePracticeSource(changedImport, FSM_STARTER), null);
});

test("starter-owned exports remain valid in submitted Practice source", () => {
  assert.deepEqual(sanitizePracticeSource(PACKAGE_STARTER, PACKAGE_STARTER), {
    source: PACKAGE_STARTER,
  });
});

test("submitted Practice source cannot add or change exports", () => {
  const changedExport = PACKAGE_STARTER.replace(
    "export Tally(..), mkTally;",
    "export Tally(..), mkTally, count;"
  );

  assert.equal(sanitizePracticeSource(changedExport, PACKAGE_STARTER), null);
});

test("generated DUT Verilog drops balanced simulation-only blocks", () => {
  const source = [
    "module mkPracticeDut;",
    "  wire ready = 1'b1;",
    "  // synopsys translate_off",
    '  always @(*) $display("simulation assertion");',
    "  // synopsys translate_on",
    "endmodule",
    "",
  ].join("\n");

  assert.equal(
    stripSynthesisExcludedVerilog(source),
    "module mkPracticeDut;\n  wire ready = 1'b1;\nendmodule\n"
  );
});

test("generated DUT Verilog rejects malformed simulation-only blocks", () => {
  assert.equal(
    stripSynthesisExcludedVerilog(
      "module mkPracticeDut;\n// synopsys translate_off\nendmodule\n"
    ),
    null
  );
  assert.equal(
    stripSynthesisExcludedVerilog(
      "// synopsys translate_on\nmodule mkPracticeDut;\nendmodule\n"
    ),
    null
  );
});
