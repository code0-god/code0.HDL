package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule check0 (step == 0);
    if (dut.basisPoints0 != 0) begin
      $display("0 percent conversion failed");
      $finish(1);
    end
    step <= 1;
  endrule

  rule check1 (step == 1);
    if (dut.basisPoints1 != 10) begin
      $display("1 percent conversion failed");
      $finish(1);
    end
    step <= 2;
  endrule

  rule check37 (step == 2);
    if (dut.basisPoints37 != 370) begin
      $display("37 percent conversion failed");
      $finish(1);
    end
    step <= 3;
  endrule

  rule check99 (step == 3);
    if (dut.basisPoints99 != 990) begin
      $display("99 percent conversion failed");
      $finish(1);
    end
    step <= 4;
  endrule

  rule check100 (step == 4);
    if (dut.basisPoints100 != 1000) begin
      $display("100 percent conversion failed");
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkNegativeRange (step == 5);
    if (dut.acceptsNeg1) begin
      $display("-1 must be outside the literal range");
      $finish(1);
    end
    step <= 6;
  endrule

  rule checkLowerBoundary (step == 6);
    if (!dut.accepts0) begin
      $display("0 must be inside the literal range");
      $finish(1);
    end
    step <= 7;
  endrule

  rule checkMiddleRange (step == 7);
    if (!dut.accepts73) begin
      $display("73 must be inside the literal range");
      $finish(1);
    end
    step <= 8;
  endrule

  rule checkUpperBoundary (step == 8);
    if (!dut.accepts100) begin
      $display("100 must be inside the literal range");
      $finish(1);
    end
    step <= 9;
  endrule

  rule checkAboveRange (step == 9);
    if (dut.accepts101) begin
      $display("101 must be outside the literal range");
      $finish(1);
    end
    step <= 10;
  endrule

  rule checkRepresentationRange (step == 10);
    if (dut.accepts1023) begin
      $display("1023 must be outside the semantic literal range");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
