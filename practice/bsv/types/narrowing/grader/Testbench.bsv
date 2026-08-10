package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.lowNibble(8'h00);
    if (actual != 4'h0) begin
      $display("zero byte: expected 0, got %h", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkLowOnly (step == 1);
    let actual = dut.lowNibble(8'h0f);
    if (actual != 4'hf) begin
      $display("low-only byte: expected f, got %h", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkHighOnly (step == 2);
    let actual = dut.lowNibble(8'hf0);
    if (actual != 4'h0) begin
      $display("high-only byte: expected 0, got %h", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkMixed (step == 3);
    let actual = dut.lowNibble(8'ha5);
    if (actual != 4'h5) begin
      $display("mixed byte: expected 5, got %h", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
