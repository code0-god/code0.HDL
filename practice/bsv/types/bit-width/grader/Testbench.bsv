package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.zeroExtendNibble(4'h0);
    if (actual != 8'h00) begin
      $display("zero input: expected 00, got %h", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkLowBit (step == 1);
    let actual = dut.zeroExtendNibble(4'h1);
    if (actual != 8'h01) begin
      $display("low-bit input: expected 01, got %h", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkMixed (step == 2);
    let actual = dut.zeroExtendNibble(4'ha);
    if (actual != 8'h0a) begin
      $display("mixed input: expected 0a, got %h", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkAllOne (step == 3);
    let actual = dut.zeroExtendNibble(4'hf);
    if (actual != 8'h0f) begin
      $display("all-one input: expected 0f, got %h", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
