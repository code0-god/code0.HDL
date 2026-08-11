package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.lowNibbleOf(8'h00);
    if (actual != 8'h00) begin
      $display("zero byte: expected 00, got %h", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkHighOnly (step == 1);
    let actual = dut.lowNibbleOf(8'hf0);
    if (actual != 8'h00) begin
      $display("high nibble only: expected 00, got %h", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkMixed (step == 2);
    let actual = dut.lowNibbleOf(8'ha5);
    if (actual != 8'h05) begin
      $display("mixed byte: expected 05, got %h", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkAllOnes (step == 3);
    let actual = dut.lowNibbleOf(8'hff);
    if (actual != 8'h0f) begin
      $display("all-ones byte: expected 0f, got %h", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
