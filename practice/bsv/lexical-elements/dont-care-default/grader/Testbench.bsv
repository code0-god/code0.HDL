package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkFirstLegal (step == 0);
    if (!dut.valid(3'd0) || dut.payload(3'd0) != 8'h11) begin
      $display("code 0: expected valid payload 11, got valid=%b payload=%h",
               dut.valid(3'd0), dut.payload(3'd0));
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkSecondLegal (step == 1);
    if (!dut.valid(3'd1) || dut.payload(3'd1) != 8'h22) begin
      $display("code 1: expected valid payload 22, got valid=%b payload=%h",
               dut.valid(3'd1), dut.payload(3'd1));
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkThirdLegal (step == 2);
    if (!dut.valid(3'd2) || dut.payload(3'd2) != 8'h44) begin
      $display("code 2: expected valid payload 44, got valid=%b payload=%h",
               dut.valid(3'd2), dut.payload(3'd2));
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkFourthLegal (step == 3);
    if (!dut.valid(3'd3) || dut.payload(3'd3) != 8'h88) begin
      $display("code 3: expected valid payload 88, got valid=%b payload=%h",
               dut.valid(3'd3), dut.payload(3'd3));
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkFirstIllegal (step == 4);
    if (dut.valid(3'd4)) begin
      $display("code 4: expected valid=0, got valid=1");
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkSecondIllegal (step == 5);
    if (dut.valid(3'd5)) begin
      $display("code 5: expected valid=0, got valid=1");
      $finish(1);
    end
    step <= 6;
  endrule

  rule checkThirdIllegal (step == 6);
    if (dut.valid(3'd6)) begin
      $display("code 6: expected valid=0, got valid=1");
      $finish(1);
    end
    step <= 7;
  endrule

  rule checkFourthIllegal (step == 7);
    if (dut.valid(3'd7)) begin
      $display("code 7: expected valid=0, got valid=1");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
