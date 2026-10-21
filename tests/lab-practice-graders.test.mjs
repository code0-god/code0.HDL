import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { BASE, headers } from "./lab-helpers.mjs";

/** The editable skeleton of the BSV counter checkpoint, replaced whole by every variant. */
const CLEAR_ENABLE_TODO =
  "    // TODO: clear takes priority and returns q to 0; otherwise enable advances\n" +
  "    // q by one, wrapping from 15 to 0; otherwise q holds.\n" +
  "  endmethod\n" +
  "\n" +
  "  method Bit#(4) value;\n" +
  "    // TODO: report the current state.\n" +
  "    return ?;";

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
  {
    problemId: "expressions/select-op",
    starterPath: "practice/bsv/expressions/select-op/starter/Main.bsv",
    from: "  return ?;",
    to:
      "  case (sel)\n" +
      "    2'd0: return a & b;\n" +
      "    2'd1: return a | b;\n" +
      "    2'd2: return a ^ b;\n" +
      "    default: return ~(a | b);\n" +
      "  endcase",
  },
  {
    problemId: "modules-and-interfaces/clear-enable-counter",
    starterPath: "practice/bsv/modules-and-interfaces/clear-enable-counter/starter/Main.bsv",
    from: CLEAR_ENABLE_TODO,
    to:
      "    if (clear) q <= 0;\n" +
      "    else if (enable) q <= q + 1;\n" +
      "  endmethod\n" +
      "\n" +
      "  method Bit#(4) value;\n" +
      "    return q;",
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
    problemId: "expressions/select-op",
    starterPath: "practice/bsv/expressions/select-op/starter/Main.bsv",
    shortcut: "a swapped AND/OR mapping",
    from: "  return ?;",
    to:
      "  case (sel)\n" +
      "    2'd0: return a | b;\n" +
      "    2'd1: return a & b;\n" +
      "    2'd2: return a ^ b;\n" +
      "    default: return ~(a | b);\n" +
      "  endcase",
  },
  {
    problemId: "expressions/select-op",
    starterPath: "practice/bsv/expressions/select-op/starter/Main.bsv",
    shortcut: "NAND where NOR is required",
    from: "  return ?;",
    to:
      "  case (sel)\n" +
      "    2'd0: return a & b;\n" +
      "    2'd1: return a | b;\n" +
      "    2'd2: return a ^ b;\n" +
      "    default: return ~(a & b);\n" +
      "  endcase",
  },
  {
    problemId: "modules-and-interfaces/clear-enable-counter",
    starterPath: "practice/bsv/modules-and-interfaces/clear-enable-counter/starter/Main.bsv",
    shortcut: "enable winning over clear",
    from: CLEAR_ENABLE_TODO,
    to:
      "    if (enable) q <= q + 1;\n" +
      "    else if (clear) q <= 0;\n" +
      "  endmethod\n" +
      "\n" +
      "  method Bit#(4) value;\n" +
      "    return q;",
  },
  {
    problemId: "modules-and-interfaces/clear-enable-counter",
    starterPath: "practice/bsv/modules-and-interfaces/clear-enable-counter/starter/Main.bsv",
    shortcut: "a counter that saturates at 15 instead of wrapping",
    from: CLEAR_ENABLE_TODO,
    to:
      "    if (clear) q <= 0;\n" +
      "    else if (enable && q != 15) q <= q + 1;\n" +
      "  endmethod\n" +
      "\n" +
      "  method Bit#(4) value;\n" +
      "    return q;",
  },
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
      "    // TODO: scale whole percent by 10 (tenths of a percentage point).\n" +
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

const STARTER_FILE = { verilog: "Main.v", chisel: "Main.scala" };

// Each edit is an exact starter substring and its canonical replacement, applied in order.
const hdlGraders = [
  {
    language: "verilog",
    problemId: "basic-syntax/nibble-swap",
    edits: [
      ["assign swapped = value;", "assign swapped = {value[3:0], value[7:4]};"],
    ],
  },
  {
    language: "verilog",
    problemId: "basic-syntax/byte-merge",
    edits: [
      ["wire [3:0] taken;", "wire [7:0] taken;"],
    ],
  },
  {
    language: "verilog",
    problemId: "module/carry-out",
    edits: [
      ["assign sum = {1'b0, a + b};", "assign sum = a + b;"],
    ],
  },
  {
    language: "verilog",
    problemId: "module/full-adder-wiring",
    edits: [
      ["half_adder second (.a(a),  .b(cin)", "half_adder second (.a(s1), .b(cin)"],
    ],
  },
  {
    language: "verilog",
    problemId: "testbench/decade-counter",
    edits: [
      ["    // TODO: return to 0 after 9 instead of continuing to 10.\n    else       count <= count + 1;", "    else if (count == 9) count <= 0;\n    else       count <= count + 1;"],
    ],
  },
  {
    language: "verilog",
    problemId: "testbench/reset-priority",
    edits: [
      ["    if (enable) begin\n      if (reset) count <= 0;\n      else       count <= count + 1;\n    end", "    if (reset)       count <= 0;\n    else if (enable) count <= count + 1;"],
    ],
  },
  {
    language: "chisel",
    problemId: "data-types/carry-adder",
    edits: [
      ["io.sum := io.a + io.b", "io.sum := io.a +& io.b"],
    ],
  },
  {
    language: "chisel",
    problemId: "data-types/signed-offset",
    edits: [
      ["io.addr := io.base + io.delta.asUInt", "io.addr := (io.base.asSInt + io.delta).asUInt"],
    ],
  },
  {
    language: "chisel",
    problemId: "combinational-circuits/parity-frame",
    edits: [
      ["io.frame := io.data", "io.frame := Cat(io.data.xorR, io.data)"],
    ],
  },
  {
    language: "chisel",
    problemId: "combinational-circuits/fan-override",
    edits: [
      ["  when (io.temp >= 80.U) {", "  when (io.fault) {\n    io.speed := 3.U\n  } .elsewhen (io.temp >= 80.U) {"],
    ],
  },
  {
    language: "chisel",
    problemId: "bundles-and-vecs/byte-swap",
    edits: [
      ["io.swapped := bytes.asUInt", "io.swapped := VecInit(bytes.reverse).asUInt"],
    ],
  },
  {
    language: "chisel",
    problemId: "bundles-and-vecs/status-word",
    edits: [
      ["  val count   = UInt(12.W)\n  val channel = UInt(3.W)", "  val channel = UInt(3.W)\n  val count   = UInt(12.W)"],
    ],
  },
  {
    language: "chisel",
    problemId: "modules/sort-three",
    edits: [
      ["  io.min := first.io.lo\n  io.mid := second.io.lo", "  val third = Module(new Sort2)\n  third.io.a := first.io.lo\n  third.io.b := second.io.lo\n  io.min := third.io.lo\n  io.mid := third.io.hi"],
    ],
  },
  {
    language: "chisel",
    problemId: "modules/lane-distance",
    edits: [
      ["  val unit = Module(new AbsDiff)\n  for (i <- 0 until 4) {", "  for (i <- 0 until 4) {\n    val unit = Module(new AbsDiff)"],
    ],
  },
  {
    language: "chisel",
    problemId: "enumerations/traffic-light",
    edits: [
      ["  // TODO: add a yellow phase between green and red.\n  val sRed, sGreen = Value", "  val sRed, sGreen, sYellow = Value"],
      ["      when(io.tick) { state := Light.sRed }\n    }\n  }", "      when(io.tick) { state := Light.sYellow }\n    }\n    is(Light.sYellow) {\n      when(io.tick) { state := Light.sRed }\n    }\n  }"],
      ["io.stop  := state === Light.sRed", "io.stop  := state.isOneOf(Light.sRed, Light.sYellow)"],
    ],
  },
  {
    language: "chisel",
    problemId: "enumerations/opcode-gaps",
    edits: [
      ["val branch = Value\n", "val branch = Value(0x63.U)\n"],
    ],
  },
  {
    language: "chisel",
    problemId: "muxes-and-input-selection/lowest-request",
    edits: [
      ["io.out := 0.U", "io.out := MuxCase(0.U, Seq.tabulate(4)(i => req(i) -> io.data(i)))"],
    ],
  },
  {
    language: "chisel",
    problemId: "muxes-and-input-selection/burst-lookup",
    edits: [
      ["    2.U -> 8.U,", "    3.U -> 8.U,"],
    ],
  },
  {
    language: "chisel",
    problemId: "polymorphism-and-parameterization/generic-hold",
    edits: [
      ["  io.out := io.in", "  val held = Reg(gen)\n  when(io.en) { held := io.in }\n  io.out := held"],
    ],
  },
  {
    language: "chisel",
    problemId: "polymorphism-and-parameterization/limit-width",
    edits: [
      ["log2Ceil(limit)", "log2Ceil(limit + 1)"],
    ],
  },
  {
    language: "chisel",
    problemId: "sequential-circuits/edge-counter",
    edits: [
      ["  val rise = io.in", "  val rise = io.in && !RegNext(io.in, false.B)"],
    ],
  },
  {
    language: "chisel",
    problemId: "sequential-circuits/error-monitor",
    edits: [
      ["val seen = Reg(Bool())", "val seen = RegInit(false.B)"],
    ],
  },
  {
    language: "chisel",
    problemId: "memories/read-valid",
    edits: [
      ["  // TODO: raise rvalid in the cycle where rdata holds the requested word.\n  io.rvalid := io.ren", "  io.rvalid := RegNext(io.ren, false.B)"],
    ],
  },
  {
    language: "chisel",
    problemId: "memories/regfile-read",
    edits: [
      ["val regs = SyncReadMem(8, UInt(8.W))", "val regs = Mem(8, UInt(8.W))"],
    ],
  },
  {
    language: "chisel",
    problemId: "interfaces-and-connections/gated-handshake",
    edits: [
      ["  // TODO: tell the producer in which cycles its value is taken.\n  io.in.ready := false.B", "  io.in.ready := io.out.ready && io.open"],
    ],
  },
  {
    language: "chisel",
    problemId: "interfaces-and-connections/tag-retime",
    edits: [
      ["  val stage = Reg(new Link)\n  stage := io.in\n  io.out.data  := stage.data\n  io.out.valid := stage.valid\n  io.out.tag   := io.in.tag", "  val stage = Reg(new TaggedLink)\n  stage := io.in\n  io.out := stage"],
    ],
  },
  {
    language: "chisel",
    problemId: "introduction/constant-scaler",
    edits: [
      ["      // TODO: when bit number `bit` of factor is 1, add term to total.\n", "      if (((factor >> bit) & 1) == 1) {\n        total = total + term\n      }\n"],
    ],
  },
  {
    language: "chisel",
    problemId: "introduction/gain-stages",
    edits: [
      ["for (i <- 1 to bias) {", "for (i <- 1 to doublings) {"],
    ],
  },
  {
    language: "chisel",
    problemId: "printing/hex-char",
    edits: [
      ["io.ascii := '0'.U + io.digit", "io.ascii := Mux(io.digit < 10.U, '0'.U + io.digit, 'a'.U + (io.digit - 10.U))"],
    ],
  },
  {
    language: "chisel",
    problemId: "printing/frame-checksum",
    edits: [
      ["  when (io.start) {\n    sum := 0.U\n  }\n  when (io.valid) {\n    sum := sum + io.data\n  }\n", "  when (io.valid) {\n    sum := Mux(io.start, io.data, sum + io.data)\n  }\n"],
    ],
  },
  {
    language: "chisel",
    problemId: "testbench/pulse-stretch",
    edits: [
      ["  // TODO: a trig loads count with 3; otherwise count steps down to 0 and stays there.\n", "  when (io.trig) {\n    count := 3.U\n  } .elsewhen (count =/= 0.U) {\n    count := count - 1.U\n  }\n"],
    ],
  },
  {
    language: "chisel",
    problemId: "testbench/countdown-done",
    edits: [
      [".elsewhen (count > 1.U) {", ".elsewhen (count =/= 0.U) {"],
    ],
  },
  {
    language: "chisel",
    problemId: "waveform/pwm-latch",
    edits: [
      ["  // TODO: load level from io.duty at the edge that ends a period, and at no other edge.\n", "  when (last) {\n    level := io.duty\n  }\n"],
    ],
  },
  {
    language: "chisel",
    problemId: "waveform/tick-divider",
    edits: [
      ["  } .otherwise {\n    phase := 0.U\n  }\n", "  }\n"],
    ],
  },
  {
    language: "verilog",
    problemId: "waveform/rise-pulse",
    edits: [
      ["pulse <= level;", "pulse <= level & ~prev;"],
    ],
  },
  {
    language: "verilog",
    problemId: "state-machines/rise-fsm-repair",
    edits: [
      ["HIGH:    next = level ? HIGH : HIGH;", "HIGH:    next = level ? HIGH : LOW;"],
    ],
  },
  {
    language: "verilog",
    problemId: "state-machines/two-ones",
    edits: [
      [
        "  // TODO: name the states, declare the state register and its next value,\n  // write the next-state logic, the state register with a synchronous reset,\n  // and the output logic, following your state table.\n  assign seen = 1'b0;",
        "  localparam ZERO = 2'd0, ONE = 2'd1, TWO = 2'd2;\n  reg [1:0] state, next;\n\n  always @* begin\n    case (state)\n      ZERO:    next = din ? ONE : ZERO;\n      ONE:     next = din ? TWO : ZERO;\n      TWO:     next = din ? TWO : ZERO;\n      default: next = ZERO;\n    endcase\n  end\n\n  always @(posedge clock) begin\n    if (reset) state <= ZERO;\n    else       state <= next;\n  end\n\n  assign seen = (state == TWO);",
      ],
    ],
  },
  {
    language: "verilog",
    problemId: "state-machines/two-ones",
    edits: [
      [
        "  // TODO: name the states, declare the state register and its next value,\n  // write the next-state logic, the state register with a synchronous reset,\n  // and the output logic, following your state table.\n  assign seen = 1'b0;",
        "  reg [2:0] onehot;\n  always @(posedge clock)\n    if (reset || !din) onehot <= 3'b001;\n    else               onehot <= {onehot[2] | onehot[1], onehot[0], 1'b0};\n  assign seen = onehot[2];",
      ],
    ],
  },
  {
    language: "verilog",
    problemId: "waveform/delay-line",
    edits: [
      ["stage1 = din;\n      dout   = stage1;", "stage1 <= din;\n      dout   <= stage1;"],
    ],
  },
  {
    language: "verilog",
    problemId: "basic-syntax/select-op",
    edits: [
      [
        "    case (sel)\n      default: y = 4'b0000;\n    endcase",
        "    case (sel)\n      2'd0: y = a & b;\n      2'd1: y = a | b;\n      2'd2: y = a ^ b;\n      default: y = ~(a | b);\n    endcase",
      ],
    ],
  },
  {
    language: "verilog",
    problemId: "testbench/clear-enable-counter",
    edits: [
      ["    q <= q;", "    if (clear)       q <= 4'd0;\n    else if (enable) q <= q + 4'd1;"],
    ],
  },
  {
    language: "verilog",
    problemId: "module/fifo-flags",
    edits: [
      ["      count <= count;", "      count <= count + do_push - do_pop;"],
      ["  assign full  = 1'b0;\n  assign empty = 1'b0;", "  assign full  = (count == DEPTH);\n  assign empty = (count == 5'd0);"],
    ],
  },
  {
    language: "chisel",
    problemId: "muxes-and-input-selection/select-op",
    edits: [
      ["io.y := 0.U", "io.y := MuxLookup(io.sel, 0.U)(Seq(\n    0.U -> (io.a & io.b),\n    1.U -> (io.a | io.b),\n    2.U -> (io.a ^ io.b),\n    3.U -> ~(io.a | io.b)\n  ))"],
    ],
  },
  {
    language: "chisel",
    problemId: "sequential-circuits/clear-enable-counter",
    edits: [
      [
        "  // TODO: at every rising edge, clear makes q 0; otherwise enable adds one and wraps after 15; otherwise q holds.",
        "  when(io.clear) {\n    q := 0.U\n  }.elsewhen(io.enable) {\n    q := q + 1.U\n  }",
      ],
    ],
  },
];

// Realistic wrong answers for the HDL checkpoints, each applied to the starter.
const hdlRejected = [
  {
    language: "verilog",
    problemId: "state-machines/two-ones",
    shortcut: "a Mealy output that reads din",
    edits: [[
      "  assign seen = 1'b0;",
      "  localparam ZERO = 2'd0, ONE = 2'd1, TWO = 2'd2;\n  reg [1:0] state, next;\n  always @* begin\n    case (state)\n      ZERO:    next = din ? ONE : ZERO;\n      ONE:     next = din ? TWO : ZERO;\n      TWO:     next = din ? TWO : ZERO;\n      default: next = ZERO;\n    endcase\n  end\n  always @(posedge clock) begin\n    if (reset) state <= ZERO;\n    else       state <= next;\n  end\n  assign seen = (state != ZERO) & din;",
    ]],
  },
  {
    language: "verilog",
    problemId: "state-machines/two-ones",
    shortcut: "a TWO state that falls back to ONE on another 1",
    edits: [[
      "  assign seen = 1'b0;",
      "  localparam ZERO = 2'd0, ONE = 2'd1, TWO = 2'd2;\n  reg [1:0] state, next;\n  always @* begin\n    case (state)\n      ZERO:    next = din ? ONE : ZERO;\n      ONE:     next = din ? TWO : ZERO;\n      TWO:     next = din ? ONE : ZERO;\n      default: next = ZERO;\n    endcase\n  end\n  always @(posedge clock) begin\n    if (reset) state <= ZERO;\n    else       state <= next;\n  end\n  assign seen = (state == TWO);",
    ]],
  },
  {
    language: "verilog",
    problemId: "state-machines/rise-fsm-repair",
    shortcut: "a registered rise one cycle late",
    edits: [[
      "HIGH:    next = level ? HIGH : HIGH;",
      "HIGH:    next = level ? HIGH : LOW;",
    ], [
      "  assign rise = (state == LOW) & level;",
      "  reg late;\n  always @(posedge clock) late <= (state == LOW) & level;\n  assign rise = late;",
    ]],
  },
  {
    language: "verilog",
    problemId: "basic-syntax/select-op",
    shortcut: "a case with no branch for sel 3 (a latch)",
    edits: [["    case (sel)\n      default: y = 4'b0000;\n    endcase", "    case (sel)\n      2'd0: y = a & b;\n      2'd1: y = a | b;\n      2'd2: y = a ^ b;\n    endcase"]],
  },
  {
    language: "verilog",
    problemId: "testbench/clear-enable-counter",
    shortcut: "enable winning over clear",
    edits: [["    q <= q;", "    if (enable)     q <= q + 4'd1;\n    else if (clear) q <= 4'd0;"]],
  },
  {
    language: "verilog",
    problemId: "module/fifo-flags",
    shortcut: "full one word early (count == DEPTH - 1)",
    edits: [
      ["      count <= count;", "      count <= count + do_push - do_pop;"],
      ["  assign full  = 1'b0;\n  assign empty = 1'b0;", "  assign full  = (count == DEPTH - 1);\n  assign empty = (count == 5'd0);"],
    ],
  },
  {
    language: "verilog",
    problemId: "module/fifo-flags",
    shortcut: "a push while full that overwrites",
    edits: [
      ["  wire do_push = push && !full;", "  wire do_push = push;"],
      ["      count <= count;", "      count <= count + do_push - do_pop;"],
      ["  assign full  = 1'b0;\n  assign empty = 1'b0;", "  assign full  = (count == DEPTH);\n  assign empty = (count == 5'd0);"],
    ],
  },
  {
    language: "chisel",
    problemId: "muxes-and-input-selection/select-op",
    shortcut: "a registered output",
    edits: [["io.y := 0.U", "io.y := RegNext(MuxLookup(io.sel, 0.U)(Seq(\n    0.U -> (io.a & io.b),\n    1.U -> (io.a | io.b),\n    2.U -> (io.a ^ io.b),\n    3.U -> ~(io.a | io.b)\n  )), 0.U)"]],
  },
  {
    language: "chisel",
    problemId: "sequential-circuits/clear-enable-counter",
    shortcut: "a wrap one step early",
    edits: [[
      "  // TODO: at every rising edge, clear makes q 0; otherwise enable adds one and wraps after 15; otherwise q holds.",
      "  when(io.clear) {\n    q := 0.U\n  }.elsewhen(io.enable) {\n    q := Mux(q === 14.U, 0.U, q + 1.U)\n  }",
    ]],
  },
];

for (const rejected of hdlRejected) {
  test(`${rejected.language}/${rejected.problemId} rejects ${rejected.shortcut}`, { timeout: 300_000 }, async () => {
    const starter = readFileSync(
      `practice/${rejected.language}/${rejected.problemId}/starter/${STARTER_FILE[rejected.language]}`,
      "utf-8"
    );
    let source = starter;
    for (const [from, to] of rejected.edits) {
      assert.equal(source.split(from).length, 2, `${rejected.problemId}: edit anchor must be unique`);
      source = source.replace(from, to);
    }
    const response = await fetch(`${BASE}/api/practice/grade`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({ problemId: rejected.problemId, language: rejected.language, source }),
    });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).passed, false);
  });
}

for (const grader of hdlGraders) {
  test(`${grader.language}/${grader.problemId} starter fails and canonical correction passes`, { timeout: 300_000 }, async () => {
    const starter = readFileSync(
      `practice/${grader.language}/${grader.problemId}/starter/${STARTER_FILE[grader.language]}`,
      "utf-8"
    );
    let correction = starter;
    for (const [from, to] of grader.edits) {
      assert.equal(correction.split(from).length, 2, `${grader.problemId}: edit anchor must be unique`);
      correction = correction.replace(from, to);
    }

    for (const [source, passed] of [[starter, false], [correction, true]]) {
      const response = await fetch(`${BASE}/api/practice/grade`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ problemId: grader.problemId, language: grader.language, source }),
      });
      assert.equal(response.status, 200);
      assert.equal((await response.json()).passed, passed);
    }
  });
}
