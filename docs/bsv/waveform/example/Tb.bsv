package Tb;

import CounterUnit::*;

(* synthesize *)
module mkTb(Empty);
  CounterUnit dut     <- mkCounter;
  Reg#(Bool) started  <- mkReg(False);

  // $dumpvars must run once, before the counter is observed.
  rule dump (!started);
    $dumpfile("dump.vcd");
    $dumpvars;
    started <= True;
  endrule

  // No guard: dump and watch fire in the same cycle, so the first observed
  // value is 0. Gating this on `started` costs a cycle and the trace begins at 1.
  rule watch;
    $display("count = %0d", dut.value);
    if (dut.value == 5) $finish(0);
  endrule

endmodule

endpackage
