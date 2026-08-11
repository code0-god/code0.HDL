package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  BytePatcher dut <- mkBytePatcher;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule loadMixed (step == 0);
    dut.load(16'habcd);
    step <= 1;
  endrule

  rule checkMixedLoad (step == 1);
    if (dut.word != 16'habcd) begin
      $display("load must replace the complete word");
      $finish(1);
    end
    dut.patchLow(8'h34);
    step <= 2;
  endrule

  rule checkMixedPatch (step == 2);
    if (dut.word != 16'hab34) begin
      $display("patch 1 must preserve ab and replace cd with 34");
      $finish(1);
    end
    dut.load(16'h00ff);
    step <= 3;
  endrule

  rule patchZeroUpper (step == 3);
    if (dut.word != 16'h00ff) begin
      $display("second load did not replace prior state");
      $finish(1);
    end
    dut.patchLow(8'ha5);
    step <= 4;
  endrule

  rule checkZeroUpper (step == 4);
    if (dut.word != 16'h00a5) begin
      $display("patch 2 must preserve a zero upper byte");
      $finish(1);
    end
    dut.load(16'hff00);
    step <= 5;
  endrule

  rule patchFullUpper (step == 5);
    if (dut.word != 16'hff00) begin
      $display("third load did not replace prior state");
      $finish(1);
    end
    dut.patchLow(8'hff);
    step <= 6;
  endrule

  rule checkFullUpper (step == 6);
    if (dut.word != 16'hffff) begin
      $display("patch 3 must preserve an all-one upper byte");
      $finish(1);
    end
    dut.patchLow(8'h00);
    step <= 7;
  endrule

  rule checkRepeatedPatch (step == 7);
    if (dut.word != 16'hff00) begin
      $display("a repeated patch must use and preserve current state");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
