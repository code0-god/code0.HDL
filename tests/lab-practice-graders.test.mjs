import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BASE, headers } from "./lab-helpers.mjs";

const graders = [
  {
    problemId: "first-steps/intro-counter",
    starterPath: "practice/bsv/first-steps/intro-counter/starter/Main.bsv",
    from: "count <= count;",
    to: "count <= count + 1;",
  },
  {
    problemId: "first-steps/guarded-counter",
    starterPath: "practice/bsv/first-steps/guarded-counter/starter/Main.bsv",
    from: "rule step (count <= limit);",
    to: "rule step (count < limit);",
  },
  {
    problemId: "first-steps/rule-order",
    starterPath: "practice/bsv/first-steps/rule-order/starter/Main.bsv",
    from: "rule drain (collecting);",
    to: "rule drain (!collecting && !drained);",
  },
  {
    problemId: "lexical-elements/literal-value",
    starterPath: "practice/bsv/lexical-elements/literal-value/starter/Main.bsv",
    from:
      "Bit#(16) decimal = 16'd41;\n" +
      "  // TODO: convert the target value before choosing octal digits.\n" +
      "  Bit#(16) octal = 16'o42;\n" +
      "  // TODO: restore the full value instead of widening a short hex literal.\n" +
      "  Bit#(16) hex = zeroExtend(8'hbe);\n" +
      "  // TODO: use the surrounding width to produce one in every bit.\n" +
      "  Bit#(16) ones = 16'd1;",
    to:
      "Bit#(16) decimal = 16'd42;\n" +
      "  // TODO: convert the target value before choosing octal digits.\n" +
      "  Bit#(16) octal = 16'o52;\n" +
      "  // TODO: restore the full value instead of widening a short hex literal.\n" +
      "  Bit#(16) hex = 16'hbeef;\n" +
      "  // TODO: use the surrounding width to produce one in every bit.\n" +
      "  Bit#(16) ones = '1;",
  },
  {
    problemId: "lexical-elements/literal-width",
    starterPath: "practice/bsv/lexical-elements/literal-width/starter/Main.bsv",
    from: "Bit#(8) mask = '1;\n  return value & mask;",
    to: "Bit#(8) mask = 8'h0f;\n  return value & mask;",
  },
  {
    problemId: "lexical-elements/dont-care-default",
    starterPath: "practice/bsv/lexical-elements/dont-care-default/starter/Main.bsv",
    from: "default: return Decoded { valid: True, payload: 8'h00 };",
    to: "default: return Decoded { valid: False, payload: ? };",
  },
  {
    problemId: "packages/package-value",
    starterPath: "practice/bsv/packages/package-value/starter/Main.bsv",
    from: "method Bit#(8) value = ?;",
    to: "method Bit#(8) value = count;",
  },
  {
    problemId: "packages/package-guard",
    starterPath: "practice/bsv/packages/package-guard/starter/Main.bsv",
    from: "method Action admit if (seated < 6);",
    to: "method Action admit if (seated < capacity);",
  },
  {
    problemId: "packages/package-limit",
    starterPath: "practice/bsv/packages/package-limit/starter/Main.bsv",
    from: "Bit#(8) budget = ?;",
    to: "Bit#(8) budget = 12;",
  },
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
    problemId: "static-and-dynamic-semantics/rule-conflict",
    starterPath:
      "practice/bsv/static-and-dynamic-semantics/rule-conflict/starter/Main.bsv",
    from:
      "rule applyBoost (pending);\n" +
      "    resultReg <= amountReg << 1;\n" +
      "    boostCountReg <= boostCountReg + 1;\n" +
      "    pending <= False;\n" +
      "  endrule\n\n" +
      "  rule applyOffset (pending);",
    to:
      "rule applyBoost (pending && boostReg);\n" +
      "    resultReg <= amountReg << 1;\n" +
      "    boostCountReg <= boostCountReg + 1;\n" +
      "    pending <= False;\n" +
      "  endrule\n\n" +
      "  rule applyOffset (pending && !boostReg);",
  },
  {
    problemId: "static-and-dynamic-semantics/ordered-rule-transitions",
    starterPath:
      "practice/bsv/static-and-dynamic-semantics/ordered-rule-transitions/starter/Main.bsv",
    from:
      "valueReg <= valueReg + incrementReg;\n" +
      "    // TODO: continue to the state in which only doubleSecond is enabled.\n" +
      "    phase <= Idle;\n" +
      "  endrule\n\n" +
      "  // TODO: enable this rule only after addFirst has completed.\n" +
      "  rule doubleSecond (phase == AddReady);",
    to:
      "valueReg <= valueReg + incrementReg;\n" +
      "    // TODO: continue to the state in which only doubleSecond is enabled.\n" +
      "    phase <= DoubleReady;\n" +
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
    problemId: "data-types/enum-stage",
    starterPath: "practice/bsv/data-types/enum-stage/starter/Main.bsv",
    from:
      "Stage advanced = Fetch;\n" +
      "  return advanced;",
    to:
      "Stage advanced = Fetch;\n" +
      "  case (current)\n" +
      "    Fetch:   advanced = Decode;\n" +
      "    Decode:  advanced = Execute;\n" +
      "    Execute: advanced = Retire;\n" +
      "    Retire:  advanced = Fetch;\n" +
      "  endcase\n" +
      "  return stall ? current : advanced;",
  },
  {
    problemId: "data-types/struct-request",
    starterPath: "practice/bsv/data-types/struct-request/starter/Main.bsv",
    from: "return unpack(pack(req)[7:0]) + zeroExtend(req.length);",
    to: "return req.addr + zeroExtend(req.length);",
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
    problemId: "typeclasses-and-provisos/custom-bits",
    starterPath: "practice/bsv/typeclasses-and-provisos/custom-bits/starter/Main.bsv",
    from:
      "      2'b00:   return Idle;\n" +
      "      2'b01:   return Start;\n" +
      "      default: return Stop;",
    to:
      "      2'b10:   return Start;\n" +
      "      2'b11:   return Stop;\n" +
      "      default: return Idle;",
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
    problemId: "variable-declarations-and-statements/register-selection",
    starterPath:
      "practice/bsv/variable-declarations-and-statements/register-selection/starter/Main.bsv",
    from: "wordReg <= zeroExtend(replacement);",
    to: "wordReg[7:0] <= replacement;",
  },
  {
    problemId: "variable-declarations-and-statements/control-flow-function",
    starterPath:
      "practice/bsv/variable-declarations-and-statements/control-flow-function/starter/Main.bsv",
    from:
      "UInt#(4) count = 0;\n" +
      "  // TODO: test all eight bits with a statically bounded for loop and\n" +
      "  // accumulate one for every bit that is set.\n" +
      "  return count;",
    to:
      "UInt#(4) count = 0;\n" +
      "  for (Integer i = 0; i < 8; i = i + 1) begin\n" +
      "    if (value[i] == 1) count = count + 1;\n" +
      "  end\n" +
      "  return count;",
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
  {
    problemId: "expressions/action-value",
    starterPath: "practice/bsv/expressions/action-value/starter/Main.bsv",
    from: "return next + 1;",
    to: "return next;",
  },
  {
    problemId: "expressions/rule-expression",
    starterPath: "practice/bsv/expressions/rule-expression/starter/Main.bsv",
    from: "    // TODO: add a guarded rule that increments count up to bound.",
    to:
      "    rule increment (count < bound);\n" +
      "      count <= count + 1;\n" +
      "    endrule",
  },
  {
    problemId: "pattern-matching/nested-request",
    starterPath: "practice/bsv/pattern-matching/nested-request/starter/Main.bsv",
    from: "  // TODO: match Data and Flush, extracting only the payload field.\n  return 8'h00;",
    to:
      "  case (packet) matches\n" +
      "    tagged Data (Request { payload: .value }): return value;\n" +
      "    tagged Flush: return 8'h00;\n" +
      "  endcase",
  },
  {
    problemId: "pattern-matching/opcode-filter",
    starterPath: "practice/bsv/pattern-matching/opcode-filter/starter/Main.bsv",
    from: "8'b1010_???? &&& (instruction[3:0] <= 10): return instruction[3:0];",
    to: "8'b1010_???? &&& (instruction[3:0] < 10): return instruction[3:0];",
  },
  {
    problemId: "pattern-matching/tuple-fields",
    starterPath: "practice/bsv/pattern-matching/tuple-fields/starter/Main.bsv",
    from:
      "  // TODO: bind the tuple fields to upper and lower with match assignment.\n" +
      "  return 8'h00;",
    to:
      "  match {.upper, .lower} = fields;\n" +
      "  return { upper, lower };",
  },
  {
    problemId: "finite-state-machines/ordered-steps",
    starterPath: "practice/bsv/finite-state-machines/ordered-steps/starter/Main.bsv",
    from:
      "  // TODO: return a seq statement that writes 3, then adds 4.\n" +
      "  return seq\n" +
      "    noAction;\n" +
      "  endseq;",
    to:
      "  return seq\n" +
      "    value <= 3;\n" +
      "    value <= value + 4;\n" +
      "  endseq;",
  },
  {
    problemId: "finite-state-machines/repeat-action",
    starterPath: "practice/bsv/finite-state-machines/repeat-action/starter/Main.bsv",
    from: "    repeat (3) seq",
    to: "    repeat (4) seq",
  },
  {
    problemId: "finite-state-machines/finish-after-await",
    starterPath: "practice/bsv/finite-state-machines/finish-after-await/starter/Main.bsv",
    from:
      "    done <= True;\n" +
      "    await (ready);\n" +
      "    result <= 8'h2a;",
    to:
      "    await (ready);\n" +
      "    result <= 8'h2a;\n" +
      "    done <= True;",
  },
  {
    problemId: "important-primitives/split-fields",
    starterPath: "practice/bsv/important-primitives/split-fields/starter/Main.bsv",
    from:
      "    // TODO: use split so the result type determines both field widths.\n" +
      "    return tuple2(0, 0);",
    to: "    return split(frame);",
  },
  {
    problemId: "important-primitives/fifo-order",
    starterPath: "practice/bsv/important-primitives/fifo-order/starter/Main.bsv",
    from:
      "    // TODO: return the oldest entry and remove that same entry.\n" +
      "    noAction;\n" +
      "    return 0;",
    to:
      "    queue.deq;\n" +
      "    return queue.first;",
  },
  {
    problemId: "important-primitives/fifof-backpressure",
    starterPath:
      "practice/bsv/important-primitives/fifof-backpressure/starter/Main.bsv",
    from: "  method Bool canEnq = queue.notEmpty;",
    to: "  method Bool canEnq = queue.notFull;",
  },
  {
    problemId: "guiding-the-compiler-with-attributes/always-enabled-counter",
    starterPath:
      "practice/bsv/guiding-the-compiler-with-attributes/always-enabled-counter/starter/Main.bsv",
    from: "  // TODO: declare tick as always enabled.",
    to: "  (* always_enabled *)",
  },
  {
    problemId:
      "guiding-the-compiler-with-attributes/implicit-condition-contract",
    starterPath:
      "practice/bsv/guiding-the-compiler-with-attributes/implicit-condition-contract/starter/Main.bsv",
    from: "  (* no_implicit_conditions *)\n",
    to: "",
  },
  {
    problemId: "guiding-the-compiler-with-attributes/always-ready-buffer",
    starterPath:
      "practice/bsv/guiding-the-compiler-with-attributes/always-ready-buffer/starter/Main.bsv",
    from: "  (* always_ready *)\n",
    to: "",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-write",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-write/starter/Main.bsv",
    from:
      "  // TODO: pass the requested value to the imported RTL unchanged.\n" +
      "  return 0;",
    to: "  return value;",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-read",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-read/starter/Main.bsv",
    from: "  return 0;",
    to: "  return value;",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-parameter",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-parameter/starter/Main.bsv",
    from:
      "// TODO: provide initial value 8'h2a to the immutable wrapper.\n" +
      "Bit#(8) importedInitialValue = 0;",
    to: "Bit#(8) importedInitialValue = 8'h2a;",
  },
  {
    problemId: "embedding-c-in-bsv/scalar-carrier",
    starterPath:
      "practice/bsv/embedding-c-in-bsv/scalar-carrier/starter/Main.bsv",
    from:
      "  // TODO: keep the low eight bits used by the C carrier.\n" +
      "  return 0;",
    to: "  return truncate(value);",
  },
  {
    problemId: "embedding-c-in-bsv/signed-carrier",
    starterPath:
      "practice/bsv/embedding-c-in-bsv/signed-carrier/starter/Main.bsv",
    from: "  return 0;",
    to: "  return pack(value);",
  },
  {
    problemId: "embedding-c-in-bsv/vector-width",
    starterPath:
      "practice/bsv/embedding-c-in-bsv/vector-width/starter/Main.bsv",
    from:
      "  // TODO: return the type-level width as an eight-bit value.\n" +
      "  return 0;",
    to: "  return fromInteger(valueOf(n));",
  },
];

const acceptedAlternatives = [
  {
    problemId: "lexical-elements/dont-care-default",
    starterPath: "practice/bsv/lexical-elements/dont-care-default/starter/Main.bsv",
    from: "default: return Decoded { valid: True, payload: 8'h00 };",
    to: "default: return Decoded { valid: False, payload: 8'h00 };",
  },
];

const rejectedSolutions = [
  {
    problemId: "first-steps/intro-counter",
    starterPath: "practice/bsv/first-steps/intro-counter/starter/Main.bsv",
    from:
      "rule step (count < 5);\n" +
      "    // TODO: move the counter one step forward on every cycle it fires.\n" +
      "    count <= count;",
    to:
      "rule step;\n" +
      "    // TODO: move the counter one step forward on every cycle it fires.\n" +
      "    count <= count + 1;",
  },
  {
    problemId: "first-steps/guarded-counter",
    starterPath: "practice/bsv/first-steps/guarded-counter/starter/Main.bsv",
    from: "method Bool atLimit = count == limit;",
    to: "method Bool atLimit = count >= limit;",
  },
  {
    problemId: "first-steps/rule-order",
    starterPath: "practice/bsv/first-steps/rule-order/starter/Main.bsv",
    from: "    if (taken == 3) collecting <= False;\n  endrule",
    to:
      "    if (taken == 3) begin\n" +
      "      collecting <= False;\n" +
      "      result <= accumulator + zeroExtend(taken) + 1;\n" +
      "    end\n" +
      "  endrule",
  },
  {
    problemId: "lexical-elements/literal-value",
    starterPath: "practice/bsv/lexical-elements/literal-value/starter/Main.bsv",
    from:
      "Bit#(16) decimal = 16'd41;\n" +
      "  // TODO: convert the target value before choosing octal digits.\n" +
      "  Bit#(16) octal = 16'o42;\n" +
      "  // TODO: restore the full value instead of widening a short hex literal.\n" +
      "  Bit#(16) hex = zeroExtend(8'hbe);\n" +
      "  // TODO: use the surrounding width to produce one in every bit.\n" +
      "  Bit#(16) ones = 16'd1;",
    to:
      "Bit#(16) decimal = 16'd42;\n" +
      "  // TODO: convert the target value before choosing octal digits.\n" +
      "  Bit#(16) octal = 16'd52;\n" +
      "  // TODO: restore the full value instead of widening a short hex literal.\n" +
      "  Bit#(16) hex = 16'hbeef;\n" +
      "  // TODO: use the surrounding width to produce one in every bit.\n" +
      "  Bit#(16) ones = 16'd1;",
  },
  {
    problemId: "lexical-elements/literal-width",
    starterPath: "practice/bsv/lexical-elements/literal-width/starter/Main.bsv",
    shortcut: "a low-three-bit mask",
    from: "Bit#(8) mask = '1;\n  return value & mask;",
    to: "Bit#(8) mask = 8'h07;\n  return value & mask;",
  },
  {
    problemId: "lexical-elements/literal-width",
    starterPath: "practice/bsv/lexical-elements/literal-width/starter/Main.bsv",
    shortcut: "a four-bit literal in an eight-bit declaration",
    from: "Bit#(8) mask = '1;\n  return value & mask;",
    to: "Bit#(8) mask = 4'hf;\n  return value & mask;",
  },
  {
    problemId: "lexical-elements/dont-care-default",
    starterPath: "practice/bsv/lexical-elements/dont-care-default/starter/Main.bsv",
    from: "default: return Decoded { valid: True, payload: 8'h00 };",
    to: "default: return Decoded { valid: True, payload: ? };",
  },
  {
    problemId: "packages/package-value",
    starterPath: "practice/bsv/packages/package-value/starter/Main.bsv",
    from: "method Bit#(8) value = ?;",
    to: "method Bit#(8) value = 0;",
  },
  {
    problemId: "packages/package-guard",
    starterPath: "practice/bsv/packages/package-guard/starter/Main.bsv",
    from:
      "method Action admit if (seated < 6);\n" +
      "    seated <= seated + 1;\n" +
      "  endmethod",
    to:
      "method Action admit;\n" +
      "    if (seated < capacity) seated <= seated + 1;\n" +
      "  endmethod",
  },
  {
    problemId: "packages/package-limit",
    starterPath: "practice/bsv/packages/package-limit/starter/Main.bsv",
    from:
      "Bit#(8) budget = ?;\n\n" +
      "module mkMeter(Meter);\n" +
      "  Reg#(Bit#(8)) spent <- mkReg(0);\n\n" +
      "  method Action charge(Bit#(8) amount) if (spent < budget);\n" +
      "    spent <= spent + amount;\n" +
      "  endmethod",
    to:
      "Bit#(8) budget = 12;\n\n" +
      "module mkMeter(Meter);\n" +
      "  Reg#(Bit#(8)) spent <- mkReg(0);\n\n" +
      "  method Action charge(Bit#(8) amount);\n" +
      "    if (spent < budget) spent <= spent + amount;\n" +
      "  endmethod",
  },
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
    problemId: "static-and-dynamic-semantics/rule-conflict",
    starterPath:
      "practice/bsv/static-and-dynamic-semantics/rule-conflict/starter/Main.bsv",
    from:
      "rule applyBoost (pending);\n" +
      "    resultReg <= amountReg << 1;\n" +
      "    boostCountReg <= boostCountReg + 1;\n" +
      "    pending <= False;\n" +
      "  endrule\n\n" +
      "  rule applyOffset (pending);",
    to:
      "rule applyBoost (pending && !boostReg);\n" +
      "    resultReg <= amountReg << 1;\n" +
      "    boostCountReg <= boostCountReg + 1;\n" +
      "    pending <= False;\n" +
      "  endrule\n\n" +
      "  rule applyOffset (pending && boostReg);",
  },
  {
    problemId: "scheduling/implicit-condition",
    starterPath: "practice/bsv/scheduling/implicit-condition/starter/Main.bsv",
    from: "method Action bump();\n    count <= count + 1;\n  endmethod",
    to: "method Action bump();\n    if (count < 3) count <= count + 1;\n  endmethod",
  },
  {
    problemId: "data-types/enum-stage",
    starterPath: "practice/bsv/data-types/enum-stage/starter/Main.bsv",
    from: "  Stage advanced = Fetch;\n  return advanced;",
    to:
      "  Stage advanced = unpack(pack(current) + 1);\n" +
      "  return stall ? current : advanced;",
  },
  {
    problemId: "data-types/struct-request",
    starterPath: "practice/bsv/data-types/struct-request/starter/Main.bsv",
    from: "  return unpack(pack(req)[7:0]) + zeroExtend(req.length);",
    to: "  return req.addr;",
  },
  {
    problemId: "static-and-dynamic-semantics/ordered-rule-transitions",
    starterPath:
      "practice/bsv/static-and-dynamic-semantics/ordered-rule-transitions/starter/Main.bsv",
    from:
      "valueReg <= valueReg + incrementReg;\n" +
      "    // TODO: continue to the state in which only doubleSecond is enabled.\n" +
      "    phase <= Idle;\n" +
      "  endrule\n\n" +
      "  // TODO: enable this rule only after addFirst has completed.\n" +
      "  rule doubleSecond (phase == AddReady);",
    to:
      "valueReg <= (valueReg + incrementReg) << 1;\n" +
      "    // TODO: continue to the state in which only doubleSecond is enabled.\n" +
      "    phase <= Idle;\n" +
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
    problemId: "typeclasses-and-provisos/custom-bits",
    starterPath: "practice/bsv/typeclasses-and-provisos/custom-bits/starter/Main.bsv",
    from:
      "      Idle:  return 2'b01;\n" +
      "      Start: return 2'b10;\n" +
      "      Stop:  return 2'b11;",
    to:
      "      Idle:  return 2'b00;\n" +
      "      Start: return 2'b01;\n" +
      "      Stop:  return 2'b10;",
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
    problemId: "variable-declarations-and-statements/register-selection",
    starterPath:
      "practice/bsv/variable-declarations-and-statements/register-selection/starter/Main.bsv",
    from: "wordReg <= zeroExtend(replacement);",
    to: "wordReg[15:8] <= replacement;",
  },
  {
    problemId: "variable-declarations-and-statements/control-flow-function",
    starterPath:
      "practice/bsv/variable-declarations-and-statements/control-flow-function/starter/Main.bsv",
    from: "  return count;",
    to:
      "  for (Integer i = 0; i < 7; i = i + 1) begin\n" +
      "    if (value[i] == 1) count = count + 1;\n" +
      "  end\n" +
      "  return count;",
  },
  {
    problemId: "expressions/parity-frame",
    starterPath: "practice/bsv/expressions/parity-frame/starter/Main.bsv",
    from: "return { body, 1'b0 };",
    to: "return { body, ~^body };",
  },
  {
    problemId: "expressions/action-value",
    starterPath: "practice/bsv/expressions/action-value/starter/Main.bsv",
    from: "next <= next + 1;\n    return next + 1;",
    to: "next <= next;\n    return next;",
  },
  {
    problemId: "expressions/rule-expression",
    starterPath: "practice/bsv/expressions/rule-expression/starter/Main.bsv",
    from: "    // TODO: add a guarded rule that increments count up to bound.",
    to:
      "    rule increment (count <= bound);\n" +
      "      count <= count + 1;\n" +
      "    endrule",
  },
  {
    problemId: "guiding-the-compiler-with-attributes/always-enabled-counter",
    starterPath:
      "practice/bsv/guiding-the-compiler-with-attributes/always-enabled-counter/starter/Main.bsv",
    from:
      "  method Action tick(Bit#(8) delta);\n" +
      "    countReg <= countReg + delta;\n" +
      "  endmethod",
    to:
      "  method Action tick(Bit#(8) delta);\n" +
      "    noAction;\n" +
      "  endmethod\n\n" +
      "  rule incrementInternally;\n" +
      "    countReg <= countReg + 1;\n" +
      "  endrule",
  },
  {
    problemId:
      "guiding-the-compiler-with-attributes/implicit-condition-contract",
    starterPath:
      "practice/bsv/guiding-the-compiler-with-attributes/implicit-condition-contract/starter/Main.bsv",
    from: "FIFOF#(Bit#(8)) queue <- mkSizedFIFOF(2);",
    to: "FIFOF#(Bit#(8)) queue <- mkUGSizedFIFOF(2);",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-write",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-write/starter/Main.bsv",
    from: "  return 0;",
    to: "  return 8'h5a;",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-read",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-read/starter/Main.bsv",
    from: "  return 0;",
    to: "  return 8'h6b;",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-write",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-write/starter/Main.bsv",
    from:
      "function Bit#(8) mapWrite(Bit#(8) value);\n" +
      "  // TODO: pass the requested value to the imported RTL unchanged.\n" +
      "  return 0;\n" +
      "endfunction",
    to:
      "function Bit#(8) mapWrite(Bit#(8) value);\n" +
      "  return value;\n" +
      "endfunction\n\n" +
      "module mkRegisterWriter(RegisterWriter);\n" +
      "  Reg#(Bit#(8)) state <- mkReg(0);\n" +
      "  method Action load(Bit#(8) value); state <= value; endmethod\n" +
      "  method Bit#(8) read = state;\n" +
      "endmodule",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-read",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-read/starter/Main.bsv",
    from:
      "function Bit#(8) mapRead(Bit#(8) value);\n" +
      "  return 0;\n" +
      "endfunction",
    to:
      "function Bit#(8) mapRead(Bit#(8) value);\n" +
      "  return value;\n" +
      "endfunction\n\n" +
      "module mkRegisterReader(RegisterReader);\n" +
      "  Reg#(Bit#(8)) state <- mkReg(0);\n" +
      "  method Action load(Bit#(8) value); state <= value; endmethod\n" +
      "  method Bit#(8) read = state;\n" +
      "endmodule",
  },
  {
    problemId: "embedding-rtl-in-bsv/imported-register-parameter",
    starterPath:
      "practice/bsv/embedding-rtl-in-bsv/imported-register-parameter/starter/Main.bsv",
    from:
      "// TODO: provide initial value 8'h2a to the immutable wrapper.\n" +
      "Bit#(8) importedInitialValue = 0;",
    to:
      "Bit#(8) importedInitialValue = 8'h2a;\n\n" +
      "module mkInitializedRegister(InitializedRegister);\n" +
      "  Reg#(Bit#(8)) state <- mkReg(8'h2a);\n" +
      "  method Action write(Bit#(8) value); state <= value; endmethod\n" +
      "  method Bit#(8) read = state;\n" +
      "endmodule",
  },
  {
    problemId: "embedding-c-in-bsv/scalar-carrier",
    starterPath:
      "practice/bsv/embedding-c-in-bsv/scalar-carrier/starter/Main.bsv",
    from: "  return 0;",
    to: "  return 8'h34;",
  },
  {
    problemId: "embedding-c-in-bsv/signed-carrier",
    starterPath:
      "practice/bsv/embedding-c-in-bsv/signed-carrier/starter/Main.bsv",
    from: "  return 0;",
    to: "  return 32'hfffffff9;",
  },
  {
    problemId: "embedding-c-in-bsv/vector-width",
    starterPath:
      "practice/bsv/embedding-c-in-bsv/vector-width/starter/Main.bsv",
    from: "  return 0;",
    to: "  return 8'd17;",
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

for (const accepted of acceptedAlternatives) {
  test(`${accepted.problemId} accepts a behaviorally equivalent implementation`, { timeout: 300_000 }, async () => {
    const starter = readFileSync(accepted.starterPath, "utf-8");
    const source = starter.replace(accepted.from, accepted.to);
    assert.notEqual(source, starter, `${accepted.problemId} alternative replacement changed source`);

    const response = await fetch(`${BASE}/api/practice/grade`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ problemId: accepted.problemId, source }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).passed, true);
  });
}

for (const rejected of rejectedSolutions) {
  test(`${rejected.problemId} rejects ${rejected.shortcut ?? "a realistic conceptual shortcut"}`, { timeout: 300_000 }, async () => {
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
