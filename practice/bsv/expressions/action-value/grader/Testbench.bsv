package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(UInt#(4)) step <- mkReg(0);

  rule issueFirst (step == 0);
    let ticket <- dut.issue;
    if (ticket != 40) begin
      $display("first call did not return the pre-update ticket");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkFirstAdvance (step == 1);
    if (dut.nextValue != 41) begin
      $display("first call did not advance ticket state");
      $finish(1);
    end
    step <= 2;
  endrule

  rule issueSecond (step == 2);
    let ticket <- dut.issue;
    if (ticket != 41) begin
      $display("second call did not return the pre-update ticket");
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkSecondAdvance (step == 3);
    if (dut.nextValue != 42) begin
      $display("second call did not advance ticket state");
      $finish(1);
    end
    step <= 4;
  endrule

  rule issueThird (step == 4);
    let ticket <- dut.issue;
    if (ticket != 42) begin
      $display("third call did not return the pre-update ticket");
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkThirdAdvance (step == 5);
    if (dut.nextValue != 43) begin
      $display("third call did not advance ticket state");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
