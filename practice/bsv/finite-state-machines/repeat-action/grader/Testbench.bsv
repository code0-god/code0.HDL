package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bool) started <- mkReg(False);
  Reg#(UInt#(5)) cycle <- mkReg(0);

  rule start (!started);
    dut.start;
    started <= True;
  endrule

  rule advance (started && !dut.done);
    cycle <= cycle + 1;
    if (cycle > 12) begin
      $display("repeat FSM did not complete");
      $finish(1);
    end
  endrule

  rule finish (started && dut.done);
    if (dut.count != 4) begin
      $display("repeat FSM used the wrong iteration count");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
