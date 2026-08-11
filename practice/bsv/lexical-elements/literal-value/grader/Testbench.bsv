package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkDecimal (step == 0);
    let actual = dut.literalConstant(2'd0);
    if (actual != 16'h002a) begin
      $display("decimal literal: expected 002a, got %h", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkOctal (step == 1);
    let actual = dut.literalConstant(2'd1);
    if (actual != 16'h002a) begin
      $display("octal literal: expected 002a, got %h", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkHex (step == 2);
    let actual = dut.literalConstant(2'd2);
    if (actual != 16'hbeef) begin
      $display("hexadecimal literal: expected beef, got %h", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkOnes (step == 3);
    let actual = dut.literalConstant(2'd3);
    if (actual != 16'hffff) begin
      $display("fill literal: expected ffff, got %h", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
