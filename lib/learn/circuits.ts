/**
 * The circuits the fundamentals lessons let a reader operate in the browser.
 *
 * These are teaching models, not HDL simulations: a deterministic function of
 * the inputs for a combinational circuit, and one state transition per clock
 * edge for a sequential one. The lessons label them as concept experiments and
 * send the reader to the real toolchain for anything a compiler has to decide.
 *
 * Pure and DOM-free so the same model feeds a truth table, an interactive lab,
 * a fill-in prediction, and the node test that pins the arithmetic.
 */

export type Bit = 0 | 1;
export type Bits = Readonly<Record<string, Bit>>;
export type State = Readonly<Record<string, number>>;

export interface Combinational {
  readonly inputs: readonly string[];
  readonly outputs: readonly string[];
  eval(inputs: Bits): Bits;
}

const bit = (value: boolean | number): Bit => (value ? 1 : 0);

const gate = (fn: (a: Bit, b: Bit) => boolean): Combinational => ({
  inputs: ["a", "b"],
  outputs: ["y"],
  eval: ({ a, b }) => ({ y: bit(fn(a, b)) }),
});

export const COMBINATIONAL = {
  not: { inputs: ["a"], outputs: ["y"], eval: ({ a }) => ({ y: bit(!a) }) },
  and: gate((a, b) => Boolean(a && b)),
  or: gate((a, b) => Boolean(a || b)),
  xor: gate((a, b) => a !== b),
  nand: gate((a, b) => !(a && b)),
  nor: gate((a, b) => !(a || b)),
  xnor: gate((a, b) => a === b),
  /** `y` follows `a` while `sel` is 0 and `b` while it is 1. */
  mux2: {
    inputs: ["sel", "a", "b"],
    outputs: ["y"],
    eval: ({ sel, a, b }) => ({ y: sel ? b : a }),
  },
  /** One output per two-bit input value; exactly one is 1. */
  decoder2: {
    inputs: ["a1", "a0"],
    outputs: ["y3", "y2", "y1", "y0"],
    eval: ({ a1, a0 }) => {
      const index = a1 * 2 + a0;
      return { y3: bit(index === 3), y2: bit(index === 2), y1: bit(index === 1), y0: bit(index === 0) };
    },
  },
  "half-adder": {
    inputs: ["a", "b"],
    outputs: ["sum", "carry"],
    eval: ({ a, b }) => ({ sum: bit(a !== b), carry: bit(a && b) }),
  },
  "full-adder": {
    inputs: ["a", "b", "cin"],
    outputs: ["sum", "cout"],
    eval: ({ a, b, cin }) => {
      const total = a + b + cin;
      return { sum: bit(total % 2), cout: bit(total >= 2) };
    },
  },
} satisfies Record<string, Combinational>;

export type CircuitName = keyof typeof COMBINATIONAL;

export function isCircuitName(value: string): value is CircuitName {
  return Object.prototype.hasOwnProperty.call(COMBINATIONAL, value);
}

export interface TruthRow {
  readonly inputs: readonly Bit[];
  readonly outputs: readonly Bit[];
}

/** Every input combination in counting order, most significant input first. */
export function truthTable(name: CircuitName): readonly TruthRow[] {
  const circuit: Combinational = COMBINATIONAL[name];
  const rows: TruthRow[] = [];
  for (let value = 0; value < 2 ** circuit.inputs.length; value++) {
    const inputs = bitsOf(value, circuit.inputs.length);
    const named = Object.fromEntries(circuit.inputs.map((input, index) => [input, inputs[index]])) as Record<string, Bit>;
    const result = circuit.eval(named);
    rows.push({ inputs, outputs: circuit.outputs.map((output) => result[output]) });
  }
  return rows;
}

/** `value` as `width` bits, most significant first; negative values wrap as two's complement. */
export function bitsOf(value: number, width: number): Bit[] {
  const modulus = 2 ** width;
  const wrapped = ((value % modulus) + modulus) % modulus;
  return Array.from({ length: width }, (_, index) => bit((wrapped >> (width - 1 - index)) & 1));
}

export function unsignedValue(bits: readonly Bit[]): number {
  return bits.reduce<number>((total, current) => total * 2 + current, 0);
}

/** The same bits read as two's complement. */
export function signedValue(bits: readonly Bit[]): number {
  const unsigned = unsignedValue(bits);
  return bits[0] === 1 ? unsigned - 2 ** bits.length : unsigned;
}

export function hexOf(bits: readonly Bit[]): string {
  return unsignedValue(bits).toString(16).toUpperCase().padStart(Math.ceil(bits.length / 4), "0");
}

/** The narrowest unsigned width that holds `value`; 1 for zero. */
export function widthFor(value: number): number {
  return Math.max(1, Math.ceil(Math.log2(value + 1)));
}

/**
 * A single-clock, positive-edge sequential model. `step` is what one rising
 * edge does to the state given the inputs that were stable just before it;
 * `outputs` is what can be observed during a cycle from the state at its start
 * and the inputs applied in it.
 */
export interface Sequential {
  readonly inputs: readonly string[];
  readonly state: readonly string[];
  readonly outputs: readonly string[];
  readonly initial: State;
  step(state: State, inputs: Bits): State;
  outputs_(state: State, inputs: Bits): State;
}

export const SEQUENTIAL = {
  /** A D flip-flop: the edge copies `d` into `q`. */
  dff: {
    inputs: ["d"],
    state: ["q"],
    outputs: ["q"],
    initial: { q: 0 },
    step: (_state, { d }) => ({ q: d }),
    outputs_: (state) => ({ q: state.q }),
  },
  /** A register with an enable: the edge copies `d` only while `en` is 1. */
  "dff-enable": {
    inputs: ["d", "en"],
    state: ["q"],
    outputs: ["q"],
    initial: { q: 0 },
    step: (state, { d, en }) => ({ q: en ? d : state.q }),
    outputs_: (state) => ({ q: state.q }),
  },
  /** Toggles `q` on every edge where `t` is 1. */
  toggle: {
    inputs: ["t"],
    state: ["q"],
    outputs: ["q"],
    initial: { q: 0 },
    step: (state, { t }) => ({ q: t ? 1 - state.q : state.q }),
    outputs_: (state) => ({ q: state.q }),
  },
  /**
   * The checkpoint counter: `clear` wins over `enable`, `enable` counts modulo
   * 16, and neither holds the value. Both inputs are sampled at the edge.
   */
  counter4: {
    inputs: ["clear", "enable"],
    state: ["q"],
    outputs: ["q"],
    initial: { q: 0 },
    step: (state, { clear, enable }) => ({ q: clear ? 0 : enable ? (state.q + 1) % 16 : state.q }),
    outputs_: (state) => ({ q: state.q }),
  },
  /** Two registers in a row: `s1` follows `in` one edge later, `s2` two edges later. */
  delay2: {
    inputs: ["in"],
    state: ["s1", "s2"],
    outputs: ["s1", "s2"],
    initial: { s1: 0, s2: 0 },
    step: (state, { in: input }) => ({ s1: input, s2: state.s1 }),
    outputs_: (state) => ({ s1: state.s1, s2: state.s2 }),
  },
  /** `rise` is 1 during a cycle whose `in` is 1 while the remembered previous `in` is 0. */
  "rise-detect": {
    inputs: ["in"],
    state: ["prev"],
    outputs: ["prev", "rise"],
    initial: { prev: 0 },
    step: (_state, { in: input }) => ({ prev: input }),
    outputs_: (state, { in: input }) => ({ prev: state.prev, rise: bit(input && !state.prev) }),
  },
} satisfies Record<string, Sequential>;

export type SequentialName = keyof typeof SEQUENTIAL;

export function isSequentialName(value: string): value is SequentialName {
  return Object.prototype.hasOwnProperty.call(SEQUENTIAL, value);
}

export interface CycleRow {
  readonly cycle: number;
  readonly inputs: Bits;
  /** State at the start of the cycle, before the edge that ends it. */
  readonly before: State;
  /** What the cycle's outputs show, from `before` and `inputs`. */
  readonly outputs: State;
  /** State after the edge that ends the cycle. */
  readonly after: State;
}

/** Runs `inputs[n]` through cycle `n` from the initial state. */
export function runCycles(name: SequentialName, inputs: readonly Bits[], initial?: State): CycleRow[] {
  const model: Sequential = SEQUENTIAL[name];
  let state = initial ?? model.initial;
  return inputs.map((cycleInputs, cycle) => {
    const before = state;
    state = model.step(state, cycleInputs);
    return { cycle, inputs: cycleInputs, before, outputs: model.outputs_(before, cycleInputs), after: state };
  });
}

/**
 * Parses the compact cycle notation a lesson writes: one row per cycle, input
 * bits in model order, separated by whitespace or commas (`"1 0"`, `"1,0"`).
 */
export function parseCycles(name: SequentialName, text: string): Bits[] {
  const model: Sequential = SEQUENTIAL[name];
  return text
    .trim()
    .split(/\s*;\s*|\n+/)
    .filter((row) => row.length > 0)
    .map((row, index) => {
      const bits = row.split(/[\s,]+/).filter(Boolean);
      if (bits.length !== model.inputs.length || bits.some((value) => value !== "0" && value !== "1")) {
        throw new Error(`cycle ${index}: expected ${model.inputs.length} bits for ${model.inputs.join(", ")}, got "${row}"`);
      }
      return Object.fromEntries(model.inputs.map((input, position) => [input, bits[position] === "1" ? 1 : 0])) as Record<string, Bit>;
    });
}
