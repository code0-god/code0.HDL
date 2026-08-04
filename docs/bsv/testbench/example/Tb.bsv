package Tb;

import CounterUnit::*;

(* synthesize *)
module mkTb(Empty);
  CounterUnit dut     <- mkCounter;
  Reg#(Bool) started  <- mkReg(False);

  // Fires exactly once — sets up VCD recording on cycle 0
  rule dump (!started);
    $dumpfile("dump.vcd");
    $dumpvars;
    started <= True;
  endrule

  // No guard: fires every cycle. Because dump and watch fire in the same cycle,
  // the first observed value is 0 — not 1.
  rule watch;
    $display("count = %0d", dut.value);
    if (dut.value == 5) $finish(0);
  endrule

endmodule

endpackage
