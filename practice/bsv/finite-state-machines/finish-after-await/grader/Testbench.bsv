package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(UInt#(4)) step <- mkReg(0);

  rule start (step == 0);
    dut.start;
    step <= 1;
  endrule

  rule checkWaiting (step > 0 && step < 3);
    if (dut.doneFlag || dut.result != 0 || dut.fsmDone) begin
      $display("FSM reported work before readiness");
      $finish(1);
    end
    step <= step + 1;
  endrule

  rule releaseReady (step == 3);
    dut.releaseReady;
    step <= 4;
  endrule

  rule waitForCompletion (step >= 4 && !dut.doneFlag);
    step <= step + 1;
    if (step > 10) begin
      $display("FSM did not complete after readiness");
      $finish(1);
    end
  endrule

  rule finish (step >= 4 && dut.doneFlag);
    if (dut.result != 8'h2a) begin
      $display("completion preceded the result write");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
