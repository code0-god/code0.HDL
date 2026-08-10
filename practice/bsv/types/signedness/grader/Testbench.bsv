package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.asSignedByte(4'b0000);
    if (actual != 0) begin
      $display("zero pattern: expected 0, got %0d", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkLargestPositive (step == 1);
    let actual = dut.asSignedByte(4'b0111);
    if (actual != 7) begin
      $display("largest positive pattern: expected 7, got %0d", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkSmallestNegative (step == 2);
    let actual = dut.asSignedByte(4'b1000);
    if (actual != -8) begin
      $display("smallest negative pattern: expected -8, got %0d", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkNegativeMixed (step == 3);
    let actual = dut.asSignedByte(4'b1101);
    if (actual != -3) begin
      $display("negative mixed pattern: expected -3, got %0d", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
