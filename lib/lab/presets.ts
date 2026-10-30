import type { LabFile } from "./runtimes";

export interface LabPreset {
  id: string;
  label: string;
  /** Logical HDL selecting the browser compiler and simulator. */
  runtime: string;
  /** True when the toolchain produces a waveform worth showing. */
  hdl: boolean;
  files: LabFile[];
  /** What the terminal offers as a starting command. */
  command: string;
}

/*
 * The three HDL presets describe the same circuit — an 8-bit counter that
 * prints each value and stops at 5 — so the languages can be compared directly
 * rather than by squinting past differences in the example.
 *
 * Design and testbench are separate files, as they would be in real work: the
 * counter knows nothing about how it is exercised, and the testbench drives the
 * clock and observes it from outside.
 *
 * Each testbench is written in its own language. That is not cosmetic: a
 * Verilog testbench wrapped around a BSV or Chisel design puts the part being
 * taught in one language and the part driving it in another, which is exactly
 * the confusion these exercises exist to avoid.
 *
 * Both HDLs that need a clock produce one without leaving their language:
 * bsc builds a top-level wrapper given `-e`, and chiseltest drives the clock
 * from Scala via treadle, a JVM simulator. The alternative for Chisel would be
 * verilator, which compiles C++ per run and does not fit the sandbox limits.
 */

export const PRESETS: LabPreset[] = [
  {
    id: "cpp",
    label: "C++",
    runtime: "c++",
    hdl: false,
    command: "g++ main.cpp -o main && ./main",
    files: [
      {
        name: "main.cpp",
        content: `#include <iostream>

int main() {
    for (int count = 0; count <= 5; ++count) {
        std::cout << "count = " << count << std::endl;
    }
    return 0;
}
`,
      },
    ],
  },
  {
    id: "rust",
    label: "Rust",
    runtime: "rust",
    hdl: false,
    command: "rustc main.rs -o main && ./main",
    files: [
      {
        name: "main.rs",
        content: `fn main() {
    for count in 0..=5 {
        println!("count = {count}");
    }
}
`,
      },
    ],
  },
  {
    id: "verilog",
    label: "Verilog",
    runtime: "iverilog",
    hdl: true,
    command: "iverilog -g2012 -o sim.vvp counter.v tb.v && vvp sim.vvp",
    files: [
      {
        name: "counter.v",
        content: `module counter(input clock, input reset, output reg [7:0] count);
  always @(posedge clock) begin
    if (reset) count <= 0;
    else       count <= count + 1;
  end
endmodule
`,
      },
      {
        name: "tb.v",
        content: `module tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [7:0] count;

  counter dut(.clock(clock), .reset(reset), .count(count));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    #12 reset = 0;
  end

  always @(posedge clock) if (!reset) begin
    $display("count = %0d", count);
    if (count == 5) $finish;
  end
endmodule
`,
      },
    ],
  },
  {
    id: "bsv",
    label: "BSV",
    runtime: "bsv",
    hdl: true,
    // `-e` makes bsc emit its own top-level wrapper with a clock and reset, so
    // no Verilog is needed. `-u` pulls in Counter.bsv as a dependency. The
    // produced binary hardcodes the vvp path from build time, hence vvp.
    command:
      "bsc -verilog -u -g mkTb Tb.bsv && bsc -verilog -e mkTb -vsim iverilog -o sim.out && vvp sim.out",
    files: [
      {
        name: "CounterUnit.bsv",
        content: `package CounterUnit;

interface CounterUnit;
  method Bit#(8) value();
endinterface

(* synthesize *)
module mkCounter(CounterUnit);
  Reg#(Bit#(8)) count <- mkReg(0);

  rule inc;
    count <= count + 1;
  endrule

  method Bit#(8) value() = count;
endmodule

endpackage
`,
      },
      {
        name: "Tb.bsv",
        content: `package Tb;

import CounterUnit::*;

(* synthesize *)
module mkTb(Empty);
  CounterUnit dut     <- mkCounter;
  Reg#(Bool) started <- mkReg(False);

  // $dumpvars has to run once, before the counter is observed.
  rule dump (!started);
    $dumpfile("dump.vcd");
    $dumpvars;
    started <= True;
  endrule

  // No guard: dump and watch fire in the same cycle, so the first observed
  // value is 0. Gating this on \`started\` costs a cycle and the trace begins at 1.
  rule watch;
    $display("count = %0d", dut.value);
    if (dut.value == 5) $finish(0);
  endrule
endmodule

endpackage
`,
      },
    ],
  },
  {
    id: "chisel",
    label: "Chisel",
    runtime: "chisel",
    hdl: true,
    command: "bash build.sh",
    files: [
      {
        name: "Counter.scala",
        content: `import chisel3._

class Counter extends Module {
  val io = IO(new Bundle {
    val value = Output(UInt(8.W))
  })

  val count = RegInit(0.U(8.W))
  count := count + 1.U
  io.value := count
}
`,
      },
      {
        name: "Tb.scala",
        content: `import chisel3._
import chiseltest._
import chiseltest.RawTester.test
import chiseltest.simulator.WriteVcdAnnotation

object Main extends App {
  // chiseltest drives the clock and reads the port, so the testbench observes
  // the design from outside rather than printing from inside it.
  test(new Counter, Seq(WriteVcdAnnotation), "tb") { dut =>
    for (_ <- 0 to 5) {
      println(s"count = \${dut.io.value.peek().litValue}")
      dut.clock.step(1)
    }
  }
}
`,
      },
      {
        name: "build.sh",
        content: `set -e

# chiseltest simulates FIRRTL on the JVM through treadle — no Verilog, no
# verilator, no clock harness. That is why this pins Chisel 6: chiseltest is
# the only pure-JVM simulator and it stopped there.

CP=$(ls $CHISEL_JARS/*.jar | tr '\\n' ':')
PLUGIN=$(ls $CHISEL_JARS/chisel-plugin*.jar | head -1)

mkdir -p classes
java -cp "$CP" scala.tools.nsc.Main \\
  -classpath "$CP" -Xplugin:"$PLUGIN" -d classes Counter.scala Tb.scala

java -cp "$CP:classes" Main

# chiseltest writes under test_run_dir; surface it where the runner looks.
find test_run_dir -name "*.vcd" | head -1 | xargs -I{} cp {} dump.vcd
`,
      },
    ],
  },
];

export function presetById(id: string): LabPreset {
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0];
}

/** CodeMirror language mode key, derived from the filename. */
export function modeForFile(name: string): string {
  if (/\.(cpp|cc|cxx|h|hpp|c)$/.test(name)) return "cpp";
  if (/\.rs$/.test(name)) return "rust";
  if (/\.(v|sv)$/.test(name)) return "verilog";
  if (/\.(scala|sc)$/.test(name)) return "scala";
  if (/\.(sh|bash)$/.test(name)) return "shell";
  if (/\.bsv$/.test(name)) return "bsv";
  return "text";
}
