import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BASE, headers } from "./lab-helpers.mjs";

const graders = [
  {
    problemId: "types/bit-width",
    starterPath: "practice/bsv/types/bit-width/starter/Main.bsv",
    from: "Bit#(4) upper = ?;\n  Bit#(4) lower = ?;",
    to: "Bit#(4) upper = 0;\n  Bit#(4) lower = value;",
  },
  {
    problemId: "types/narrowing",
    starterPath: "practice/bsv/types/narrowing/starter/Main.bsv",
    from: "return value;",
    to: "return truncate(value);",
  },
  {
    problemId: "types/signedness",
    starterPath: "practice/bsv/types/signedness/starter/Main.bsv",
    from: "return unpack(zeroExtend(value));",
    to: "return signExtend(unpack(value));",
  },
  {
    problemId: "types/polymorphism",
    starterPath: "practice/bsv/types/polymorphism/starter/Main.bsv",
    from: "Bit#(n) encoded = ?;",
    to: "Bit#(n) encoded = pack(value);",
  },
  {
    problemId: "types/width-proviso",
    starterPath: "practice/bsv/types/width-proviso/starter/Main.bsv",
    from: "Bit#(m) taggedValue = ?;",
    to: "Bit#(m) taggedValue = { value, 4'hd };",
  },
  {
    problemId: "modules-and-interfaces/value-method",
    starterPath: "practice/bsv/modules-and-interfaces/value-method/starter/Main.bsv",
    from: "method Bit#(8) value = count + 1;",
    to: "method Bit#(8) value = count;",
  },
  {
    problemId: "modules-and-interfaces/action-method",
    starterPath: "practice/bsv/modules-and-interfaces/action-method/starter/Main.bsv",
    from: "count <= ?;",
    to: "count <= count + 1;",
  },
  {
    problemId: "modules-and-interfaces/actionvalue-method",
    starterPath: "practice/bsv/modules-and-interfaces/actionvalue-method/starter/Main.bsv",
    from: "return next + 1;",
    to: "return next;",
  },
  {
    problemId: "rules/atomic-update",
    starterPath: "practice/bsv/rules/atomic-update/starter/Main.bsv",
    from: "leftReg <= leftReg;\n    rightReg <= rightReg;",
    to: "leftReg <= rightReg;\n    rightReg <= leftReg;",
  },
  {
    problemId: "static-and-dynamic-semantics/ordered-rule-transitions",
    starterPath:
      "practice/bsv/static-and-dynamic-semantics/ordered-rule-transitions/starter/Main.bsv",
    from:
      "valueReg <= valueReg + incrementReg;\n    phase <= Idle;\n" +
      "  endrule\n\n" +
      "  // TODO: enable this rule only after addFirst has completed.\n" +
      "  rule doubleSecond (phase == AddReady);",
    to:
      "valueReg <= valueReg + incrementReg;\n    phase <= DoubleReady;\n" +
      "  endrule\n\n" +
      "  // TODO: enable this rule only after addFirst has completed.\n" +
      "  rule doubleSecond (phase == DoubleReady);",
  },
  {
    problemId: "scheduling/implicit-condition",
    starterPath: "practice/bsv/scheduling/implicit-condition/starter/Main.bsv",
    from: "method Action bump();",
    to: "method Action bump() if (count < 3);",
  },
  {
    problemId: "data-types/tagged-union",
    starterPath: "practice/bsv/data-types/tagged-union/starter/Main.bsv",
    from: "return 8'h00;",
    to: "case (value) matches\n    tagged Valid .payload: return payload;\n    tagged Invalid: return 8'h00;\n  endcase",
  },
  {
    problemId: "typeclasses-and-provisos/priority-instance",
    starterPath: "practice/bsv/typeclasses-and-provisos/priority-instance/starter/Main.bsv",
    from: "return 2'd0;",
    to:
      "case (value)\n" +
      "      Refresh: return 2'd0;\n" +
      "      Read:    return 2'd1;\n" +
      "      Write:   return 2'd2;\n" +
      "      Reset:   return 2'd3;\n" +
      "    endcase",
  },
  {
    problemId: "variable-declarations-and-statements/overloaded-literals",
    starterPath:
      "practice/bsv/variable-declarations-and-statements/overloaded-literals/starter/Main.bsv",
    from:
      "return Percent { basisPoints: fromInteger(value) };\n" +
      "  endfunction\n\n" +
      "  function Bool inLiteralRange(Percent target, Integer value);\n" +
      "    // TODO: accept only percentages from 0 through 100.\n" +
      "    return value >= 0 && value <= 1023;",
    to:
      "return Percent { basisPoints: fromInteger(value * 10) };\n" +
      "  endfunction\n\n" +
      "  function Bool inLiteralRange(Percent target, Integer value);\n" +
      "    // TODO: accept only percentages from 0 through 100.\n" +
      "    return value >= 0 && value <= 100;",
  },
  {
    problemId: "expressions/parity-frame",
    starterPath: "practice/bsv/expressions/parity-frame/starter/Main.bsv",
    from:
      "Bit#(7) body = { pack(ready), code, count };\n" +
      "  return { body, 1'b0 };",
    to:
      "Bit#(7) body = { pack(ready), code, count };\n" +
      "  return { body, ^body };",
  },
];

const rejectedSolutions = [
  {
    problemId: "modules-and-interfaces/actionvalue-method",
    starterPath: "practice/bsv/modules-and-interfaces/actionvalue-method/starter/Main.bsv",
    from: "next <= next + 1;\n    return next + 1;",
    to: "noAction;\n    return next;",
  },
  {
    problemId: "rules/atomic-update",
    starterPath: "practice/bsv/rules/atomic-update/starter/Main.bsv",
    from: "leftReg <= leftReg;\n    rightReg <= rightReg;",
    to: "leftReg <= 9;\n    rightReg <= 1;",
  },
  {
    problemId: "rules/atomic-update",
    starterPath: "practice/bsv/rules/atomic-update/starter/Main.bsv",
    from:
      "rule update (started);\n    // TODO: swap both registers using values read at rule entry.\n    leftReg <= leftReg;\n    rightReg <= rightReg;\n    started <= False;\n  endrule\n\n" +
      "  method Action load(Bit#(4) newLeft, Bit#(4) newRight) if (!started);\n    leftReg <= newLeft;\n    rightReg <= newRight;\n  endmethod\n\n" +
      "  method Action start if (!started);\n    started <= True;\n  endmethod",
    to:
      "rule update (started);\n    started <= False;\n  endrule\n\n" +
      "  method Action load(Bit#(4) newLeft, Bit#(4) newRight) if (!started);\n    leftReg <= newLeft;\n    rightReg <= newRight;\n  endmethod\n\n" +
      "  method Action start if (!started);\n    leftReg <= rightReg;\n    rightReg <= leftReg;\n    started <= True;\n  endmethod",
  },
  {
    problemId: "scheduling/implicit-condition",
    starterPath: "practice/bsv/scheduling/implicit-condition/starter/Main.bsv",
    from: "method Action bump();\n    count <= count + 1;\n  endmethod",
    to: "method Action bump();\n    if (count < 3) count <= count + 1;\n  endmethod",
  },
  {
    problemId: "static-and-dynamic-semantics/ordered-rule-transitions",
    starterPath:
      "practice/bsv/static-and-dynamic-semantics/ordered-rule-transitions/starter/Main.bsv",
    from:
      "valueReg <= valueReg + incrementReg;\n    phase <= Idle;\n" +
      "  endrule\n\n" +
      "  // TODO: enable this rule only after addFirst has completed.\n" +
      "  rule doubleSecond (phase == AddReady);",
    to:
      "valueReg <= (valueReg + incrementReg) << 1;\n    phase <= Idle;\n" +
      "  endrule\n\n" +
      "  // TODO: enable this rule only after addFirst has completed.\n" +
      "  rule doubleSecond (phase == DoubleReady);",
  },
  {
    problemId: "typeclasses-and-provisos/priority-instance",
    starterPath: "practice/bsv/typeclasses-and-provisos/priority-instance/starter/Main.bsv",
    from: "return 2'd0;",
    to: "return pack(value);",
  },
  {
    problemId: "variable-declarations-and-statements/overloaded-literals",
    starterPath:
      "practice/bsv/variable-declarations-and-statements/overloaded-literals/starter/Main.bsv",
    from:
      "} Percent deriving (Bits, Eq);\n\n" +
      "instance Literal#(Percent);\n" +
      "  function Percent fromInteger(Integer value);\n" +
      "    // TODO: convert a whole percentage to basis points.\n" +
      "    return Percent { basisPoints: fromInteger(value) };\n" +
      "  endfunction\n\n" +
      "  function Bool inLiteralRange(Percent target, Integer value);\n" +
      "    // TODO: accept only percentages from 0 through 100.\n" +
      "    return value >= 0 && value <= 1023;\n" +
      "  endfunction\n" +
      "endinstance",
    to: "} Percent deriving (Bits, Eq, Literal);",
  },
  {
    problemId: "expressions/parity-frame",
    starterPath: "practice/bsv/expressions/parity-frame/starter/Main.bsv",
    from: "return { body, 1'b0 };",
    to: "return { body, ~^body };",
  },
];

for (const grader of graders) {
  test(`${grader.problemId} starter fails and canonical correction passes`, { timeout: 300_000 }, async () => {
    const starter = readFileSync(grader.starterPath, "utf-8");
    const correction = starter.replace(grader.from, grader.to);
    assert.notEqual(correction, starter, `${grader.problemId} canonical replacement changed source`);

    const starterResponse = await fetch(`${BASE}/api/practice/grade`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ problemId: grader.problemId, source: starter }),
    });
    assert.equal(starterResponse.status, 200);
    assert.equal((await starterResponse.json()).passed, false);

    const correctionResponse = await fetch(`${BASE}/api/practice/grade`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ problemId: grader.problemId, source: correction }),
    });
    assert.equal(correctionResponse.status, 200);
    assert.equal((await correctionResponse.json()).passed, true);
  });
}

for (const rejected of rejectedSolutions) {
  test(`${rejected.problemId} rejects a realistic conceptual shortcut`, { timeout: 300_000 }, async () => {
    const starter = readFileSync(rejected.starterPath, "utf-8");
    const source = starter.replace(rejected.from, rejected.to);
    assert.notEqual(source, starter, `${rejected.problemId} rejected replacement changed source`);

    const response = await fetch(`${BASE}/api/practice/grade`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ problemId: rejected.problemId, source }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).passed, false);
  });
}
