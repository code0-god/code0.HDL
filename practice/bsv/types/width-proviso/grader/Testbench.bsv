package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.appendTag4(4'h0);
    if (actual != 8'h0d) begin
      $display("zero nibble: expected 0d, got %h", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkMixed (step == 1);
    let actual = dut.appendTag4(4'ha);
    if (actual != 8'had) begin
      $display("mixed nibble: expected ad, got %h", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkTwoBit (step == 2);
    let actual = dut.appendTag2(2'b11);
    if (actual != 6'b111101) begin
      $display("two-bit input: expected 111101, got %b", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkOneBit (step == 3);
    let actual = dut.appendTag1(1'b1);
    if (actual != 5'b11101) begin
      $display("one-bit input: expected 11101, got %b", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
