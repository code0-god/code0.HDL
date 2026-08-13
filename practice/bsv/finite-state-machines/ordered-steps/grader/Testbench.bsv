package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bool) started <- mkReg(False);
  Reg#(UInt#(4)) cycle <- mkReg(0);

  rule start (!started);
    dut.start;
    started <= True;
  endrule

  rule advance (started && !dut.done);
    cycle <= cycle + 1;
    if (cycle > 6) begin
      $display("ordered FSM did not complete");
      $finish(1);
    end
  endrule

  rule finish (started && dut.done);
    if (dut.value != 7) begin
      $display("ordered FSM produced the wrong value");
      $finish(1);
    end
    if (cycle < 2) begin
      $display("actions did not execute as separate FSM steps");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
