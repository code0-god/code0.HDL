package Tb;

import CounterUnit::*;

(* synthesize *)
module mkTb(Empty);
  CounterUnit dut    <- mkCounter;      // instantiate, typed by interface
  Reg#(Bool) started <- mkReg(False);

  rule dump (!started);
    $dumpfile("dump.vcd");
    $dumpvars;
    started <= True;
  endrule

  rule watch;
    $display("count = %0d", dut.value);
    if (dut.value == 5) $finish(0);
  endrule

endmodule

endpackage
