import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bitsOf, signedValue, unsignedValue, truthTable, runCycles, parseCycles } from "../../lib/learn/circuits.ts";
import { readDocExamples } from "../../tests/lab-helpers.mjs";

// Reproduce the finite-model evidence behind the editorial corrections.
// This checks machine values, never the wording of a page.
for (let width = 2; width <= 8; width++) {
  for (let value = 0; value < 2 ** width; value++) {
    const bits = bitsOf(value, width);
    assert.equal(unsignedValue(bits), value);
    const signed = signedValue(bits);
    assert.equal(signedValue([bits[0], ...bits]), signed);
    assert.equal(unsignedValue([0, ...bits]), value);
    if (bits[0] === 0) assert.equal(signedValue([0, ...bits]), signed);
    const negated = signedValue(bitsOf(-signed, width));
    assert.equal(negated, signed === 0 ? 0 : signed === -(2 ** (width - 1)) ? signed : -signed);
  }
}
for (const row of truthTable("full-adder")) {
  assert.equal(row.outputs[0] + 2 * row.outputs[1], row.inputs.reduce((a, b) => a + b, 0));
}
for (const row of truthTable("decoder2")) {
  assert.equal(row.outputs.reduce((a, b) => a + b, 0), 1);
  assert.equal(row.outputs[3 - (2 * row.inputs[0] + row.inputs[1])], 1);
}
assert.deepEqual(
  runCycles("counter4", parseCycles("counter4", "0 1; 0 1; 1 1; 0 1; 0 0")).map((row) => row.after.q),
  [1, 2, 0, 1, 1],
);
const weak = parseCycles("counter4", "1 0; 0 1; 0 1; 0 1; 0 0");
assert.equal(runCycles("counter4", weak).at(-1).after.q, 3);
const wrapped = runCycles("counter4", Array.from({ length: 16 }, () => ({ clear: 0, enable: 1 })));
assert.equal(wrapped.at(-1).after.q, 0);
const delayed = runCycles("delay2", parseCycles("delay2", "0; 0; 1; 1; 0; 1; 0"));
assert.deepEqual(delayed.map((row) => row.after.s2), [0, 0, 0, 1, 1, 0, 1]);
const rises = runCycles("rise-detect", parseCycles("rise-detect", "0; 0; 1; 1; 1; 0"));
assert.deepEqual(rises.map((row) => row.outputs.rise), [0, 0, 1, 0, 0, 0]);
assert.equal((9 + 8) & 15, 1);
assert.equal(signedValue(bitsOf(7 + 1, 4)), -8);
console.log("PASS finite models: widths, extensions, negation boundary, gates, counter, pipeline, pulse");

if (process.argv.includes("--piston")) {
  const base = process.env.EDITORIAL_PISTON_URL ?? "http://127.0.0.1:2000";
  async function execute(name, command, files, expectedCode = 0) {
    const response = await fetch(`${base}/api/v2/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        language: "lab",
        version: "1.0.0",
        files: [{ name: "main.sh", content: command }, ...files],
        compile_timeout: 10000,
        run_timeout: 30000,
      }),
      signal: AbortSignal.timeout(45000),
    });
    const result = await response.json();
    assert.equal(response.status, 200, JSON.stringify(result));
    assert.equal(result.run?.code, expectedCode, `${name}: ${JSON.stringify(result)}`);
    const output = `${result.run.stdout ?? ""}\n${result.run.stderr ?? ""}`;
    console.log(`${name}\n${output.trim()}`);
    return output;
  }
  const bsvCommand = "bsc -u -verilog -g mkTop Main.bsv && bsc -verilog -e mkTop -vsim iverilog -o sim.out && vvp sim.out";
  const arbitrary = await execute("BSV placeholder on pinned runtime", bsvCommand, [{
    name: "Main.bsv",
    content: readFileSync(new URL("../../practice/bsv/modules-and-interfaces/action-method/starter/Main.bsv", import.meta.url), "utf8"),
  }]);
  assert.match(arbitrary, /value = 170\b/);
  const percentReference = readFileSync(new URL("../../practice/bsv/variable-declarations-and-statements/overloaded-literals/grader/Reference.bsv", import.meta.url), "utf8");
  const percent = await execute("BSV custom Literal range", bsvCommand, [{
    name: "Main.bsv",
    content: percentReference.replace("\nendpackage", `
(* synthesize *)
module mkTop(Empty);
  rule show;
    Percent validValue = 100;
    Percent invalidValue = 101;
    $display("PERCENT %0d %0d %0d %0d", validValue.basisPoints, invalidValue.basisPoints,
      inLiteralRange(validValue, 100), inLiteralRange(invalidValue, 101));
    $finish(0);
  endrule
endmodule
endpackage`),
  }]);
  assert.match(percent, /PERCENT 1000 1010 1 0\b/);
  const scheduling = await execute("Verilog four-state and event ordering", "iverilog -o sim.out Main.v && vvp sim.out", [{
    name: "Main.v",
    content: `module main;
  reg clk = 0;
  reg d = 1;
  reg q = 0;
  reg unknown_value;
  wire undriven;
  always @(posedge clk) q <= d;
  initial begin
    $display("FOUR_STATE %b %b", unknown_value, undriven);
    #1 clk = 1;
    $strobe("POST_UPDATE %b", q);
    #1;
    if (q !== 1) $fatal(1, "register did not update");
    $finish;
  end
endmodule`,
  }]);
  assert.match(scheduling, /FOUR_STATE x z\b/);
  assert.match(scheduling, /POST_UPDATE 1\b/);
  console.log("PASS pinned Piston: BSV placeholder, custom Literal predicate, Verilog states and updates");

  const packageOrder = await execute("BSV import before export", bsvCommand, [{
    name: "Main.bsv",
    content: `package Main;
import FIFO::*;
export mkTop;
(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("IMPORT_BEFORE_EXPORT");
    $finish(0);
  endrule
endmodule
endpackage`,
  }]);
  assert.match(packageOrder, /IMPORT_BEFORE_EXPORT/);
  const limitSeven = await execute(
    "BSV package limit seven",
    "bsc -verilog -u -g mkTop Top.bsv && bsc -verilog -e mkTop -vsim iverilog -o sim.out && vvp sim.out",
    ["Tally.bsv", "Top.bsv"].map((name) => ({
      name,
      content: readFileSync(new URL(`../../examples/bsv/packages/default/${name}`, import.meta.url), "utf8")
        .replace("limit = 5", "limit = 7"),
    })),
  );
  assert.match(limitSeven, /stopped at 5/);
  assert.deepEqual([...limitSeven.matchAll(/^value = (\d+)$/gm)].map((match) => Number(match[1])), [0, 1, 2, 3, 4]);
  const bdpiCommand = "bsc -verilog -u -g mkTop ScalarBridge.bsv && gcc -std=c11 -Wall -Wextra -Werror -c scalar_bridge.c -o scalar_bridge.o && bsc -verilog -vsim iverilog -e mkTop -o sim.out c_add_bias.ba scalar_bridge.o && vvp sim.out";
  const missingSymbol = await execute("BSV missing BDPI symbol", bdpiCommand, [
    {
      name: "ScalarBridge.bsv",
      content: readFileSync(new URL("../../examples/bsv/embedding-c-in-bsv/scalar-link/ScalarBridge.bsv", import.meta.url), "utf8"),
    },
    {
      name: "scalar_bridge.c",
      content: readFileSync(new URL("../../examples/bsv/embedding-c-in-bsv/scalar-link/scalar_bridge.c", import.meta.url), "utf8")
        .replace("c_add_bias(", "c_add_bias2("),
    },
  ], 127);
  assert.match(missingSymbol, /undefined symbol.*c_add_bias/);
  console.log("PASS pinned Piston: package import/export order, limit-seven trace, BDPI missing-symbol diagnosis");

  const overlap = readDocExamples("bsv", "introduction").find((example) => example.id === "overlap-scheduling");
  assert.ok(overlap);
  const shadowing = await execute("BSV removing reads permits ordered shadowing", overlap.command,
    overlap.files.map((file) => ({ ...file, content: file.content.replaceAll("&& winner == 0", "") })));
  assert.match(shadowing, /\(G0036\)/);
  assert.match(shadowing, /\(G0117\)/);
  assert.doesNotMatch(shadowing, /\(G0010\)|\(G0021\)/);
  assert.match(shadowing, /OVERLAP_SCHEDULING compatible=1,2 winner=2/);
  for (const rule of ["chooseOne", "chooseTwo"]) {
    assert.match(shadowing.split(`Rule: ${rule}\n`)[1].split("\nRule:")[0], /Blocking rules: \(none\)/);
  }

  const independent = await execute("BSV independent target registers", overlap.command,
    overlap.files.map((file) => ({ ...file, content: file.content.replace("winner <= 2;", "right <= 3;") })));
  assert.match(independent, /OVERLAP_SCHEDULING compatible=1,3 winner=1/);
  assert.doesNotMatch(independent, /\(G0010\)|\(G0021\)/);

  const urgent = await execute("BSV explicit urgency selects the other rule", overlap.command,
    overlap.files.map((file) => ({
      ...file,
      content: file.content.replace("rule chooseOne", '(* descending_urgency = "chooseTwo, chooseOne" *)\n  rule chooseOne'),
    })));
  assert.match(urgent, /\(G0021\)/);
  assert.doesNotMatch(urgent, /\(G0010\)/);
  assert.match(urgent, /OVERLAP_SCHEDULING compatible=1,2 winner=2/);
  assert.match(urgent.split("Rule: chooseOne\n")[1].split("\nRule:")[0], /Blocking rules: chooseTwo/);

  const sequential = readDocExamples("bsv", "static-and-dynamic-semantics").find((example) => example.id === "one-rule-at-a-time");
  assert.ok(sequential);
  const cyclic = await execute("BSV cross-register read/write cycle", sequential.command,
    sequential.files.map((file) => ({ ...file, content: file.content.replace("x <= x + 1;", "x <= y + 1;") })));
  assert.match(cyclic, /\(G0010\)/);
  assert.match(cyclic, /\(G0021\)/);
  assert.match(cyclic, /x=0 y=0/);

  const conflict = readDocExamples("bsv", "static-and-dynamic-semantics").find((example) => example.id === "rule-conflict");
  assert.ok(conflict);
  const twice = await execute("BSV two writes within one rule", conflict.command,
    conflict.files.map((file) => ({ ...file, content: file.content.replace("value <= 1;", "value <= 1;\n    value <= 2;") })), 1);
  assert.match(twice, /\(G0004\)/);
  console.log("PASS pinned Piston: shadowing, independent writes, explicit urgency, cyclic reads, duplicate writes");
}
