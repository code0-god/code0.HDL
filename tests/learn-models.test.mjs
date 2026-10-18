import assert from "node:assert/strict";
import { test } from "node:test";

const {
  COMBINATIONAL, SEQUENTIAL, bitsOf, hexOf, parseCycles, runCycles, signedValue, truthTable, unsignedValue, widthFor,
} = await import("../lib/learn/circuits.ts");

test("gates match their truth tables", () => {
  const rows = (name) => truthTable(name).map((row) => row.outputs[0]);
  assert.deepEqual(rows("and"), [0, 0, 0, 1]);
  assert.deepEqual(rows("or"), [0, 1, 1, 1]);
  assert.deepEqual(rows("xor"), [0, 1, 1, 0]);
  assert.deepEqual(rows("nand"), [1, 1, 1, 0]);
  assert.deepEqual(rows("nor"), [1, 0, 0, 0]);
  assert.deepEqual(rows("xnor"), [1, 0, 0, 1]);
  assert.deepEqual(rows("not"), [1, 0]);
});

test("mux, decoder and adders", () => {
  assert.deepEqual(COMBINATIONAL.mux2.eval({ sel: 0, a: 1, b: 0 }), { y: 1 });
  assert.deepEqual(COMBINATIONAL.mux2.eval({ sel: 1, a: 1, b: 0 }), { y: 0 });
  assert.deepEqual(COMBINATIONAL.decoder2.eval({ a1: 1, a0: 0 }), { y3: 0, y2: 1, y1: 0, y0: 0 });
  for (const row of truthTable("decoder2")) assert.equal(row.outputs.filter((bit) => bit === 1).length, 1);
  assert.deepEqual(COMBINATIONAL["half-adder"].eval({ a: 1, b: 1 }), { sum: 0, carry: 1 });
  for (const row of truthTable("full-adder")) {
    const [a, b, cin] = row.inputs;
    const [sum, cout] = row.outputs;
    assert.equal(cout * 2 + sum, a + b + cin);
  }
});

test("numbers: bits, unsigned, two's complement, hex, width", () => {
  assert.deepEqual(bitsOf(9, 4), [1, 0, 0, 1]);
  assert.deepEqual(bitsOf(17, 4), [0, 0, 0, 1], "17 truncates to 4 bits");
  assert.deepEqual(bitsOf(-1, 4), [1, 1, 1, 1]);
  assert.equal(unsignedValue([1, 1, 1, 1]), 15);
  assert.equal(signedValue([1, 1, 1, 1]), -1);
  assert.equal(signedValue([1, 0, 0, 0]), -8);
  assert.equal(signedValue([0, 1, 1, 1]), 7);
  assert.equal(hexOf(bitsOf(0xbe, 8)), "BE");
  assert.equal(hexOf(bitsOf(5, 4)), "5");
  assert.equal(widthFor(0), 1);
  assert.equal(widthFor(15), 4);
  assert.equal(widthFor(16), 5);
  assert.equal(widthFor(255), 8);
});

test("counter4 follows the checkpoint contract", () => {
  const rows = runCycles("counter4", parseCycles("counter4", "1 1; 0 1; 0 1; 0 0; 0 1; 1 0; 0 1"));
  assert.deepEqual(rows.map((row) => row.after.q), [0, 1, 2, 2, 3, 0, 1]);
  const toWrap = runCycles("counter4", Array.from({ length: 17 }, () => ({ clear: 0, enable: 1 })));
  assert.equal(toWrap[14].after.q, 15);
  assert.equal(toWrap[15].after.q, 0, "15 wraps to 0");
  assert.equal(toWrap[16].after.q, 1);
});

test("delays and edge detection observe the one-cycle rule", () => {
  const input = parseCycles("delay2", "1;0;0;1;0");
  const rows = runCycles("delay2", input);
  assert.deepEqual(rows.map((row) => row.after.s1), [1, 0, 0, 1, 0]);
  assert.deepEqual(rows.map((row) => row.after.s2), [0, 1, 0, 0, 1]);
  const rise = runCycles("rise-detect", parseCycles("rise-detect", "1;1;0;1;0"));
  assert.deepEqual(rise.map((row) => row.outputs.rise), [1, 0, 0, 1, 0]);
  assert.deepEqual(runCycles("toggle", parseCycles("toggle", "1;1;0;1")).map((row) => row.after.q), [1, 0, 0, 1]);
  assert.deepEqual(runCycles("dff-enable", parseCycles("dff-enable", "1 1;0 0;0 1")).map((row) => row.after.q), [1, 1, 0]);
  assert.equal(SEQUENTIAL.dff.step({ q: 0 }, { d: 1 }).q, 1);
});

test("cycle notation rejects the wrong number of bits", () => {
  assert.throws(() => parseCycles("counter4", "1"), /expected 2 bits/);
  assert.throws(() => parseCycles("dff", "2"), /expected 1 bits/);
});
