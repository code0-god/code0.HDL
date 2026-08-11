package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule startOne (step == 0);
    dut.start(8'd10, 8'd3);
    step <= 1;
  endrule

  rule entryOne (step == 1);
    if (dut.value != 10 || dut.stage != 1 || !dut.busy) begin
      $display("case 1: start state was not preserved");
      $finish(1);
    end
    step <= 2;
  endrule

  rule addedOne (step == 2);
    if (dut.value != 13 || dut.stage != 2 || !dut.busy) begin
      $display("case 1: add was not a distinct first transition");
      $finish(1);
    end
    step <= 3;
  endrule

  rule finalOne (step == 3);
    if (dut.value != 26 || dut.stage != 0 || dut.busy) begin
      $display("case 1: double did not complete the operation");
      $finish(1);
    end
    step <= 4;
  endrule

  rule startTwo (step == 4);
    dut.start(8'hf0, 8'h21);
    step <= 5;
  endrule

  rule entryTwo (step == 5);
    if (dut.value != 8'hf0 || dut.stage != 1 || !dut.busy) begin
      $display("case 2: start state was not preserved");
      $finish(1);
    end
    step <= 6;
  endrule

  rule addedTwo (step == 6);
    if (dut.value != 8'h11 || dut.stage != 2 || !dut.busy) begin
      $display("case 2: eight-bit addition did not wrap correctly");
      $finish(1);
    end
    step <= 7;
  endrule

  rule finalTwo (step == 7);
    if (dut.value != 8'h22 || dut.stage != 0 || dut.busy) begin
      $display("case 2: wrapped intermediate was not doubled");
      $finish(1);
    end
    step <= 8;
  endrule

  rule startThree (step == 8);
    dut.start(8'h80, 8'h80);
    step <= 9;
  endrule

  rule entryThree (step == 9);
    if (dut.value != 8'h80 || dut.stage != 1 || !dut.busy) begin
      $display("case 3: start state was not preserved");
      $finish(1);
    end
    step <= 10;
  endrule

  rule addedThree (step == 10);
    if (dut.value != 0 || dut.stage != 2 || !dut.busy) begin
      $display("case 3: zero-producing overflow was not observable");
      $finish(1);
    end
    step <= 11;
  endrule

  rule finalThree (step == 11);
    if (dut.value != 0 || dut.stage != 0 || dut.busy) begin
      $display("case 3: operation did not return to idle");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
