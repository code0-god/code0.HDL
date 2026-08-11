package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(5)) step <- mkReg(0);

  rule initialState (step == 0);
    if (dut.boostCount != 0 || dut.offsetCount != 0 || dut.busy) begin
      $display("case 0: no rule may fire before a request arrives");
      $finish(1);
    end
    step <= 1;
  endrule

  rule startOffset (step == 1);
    dut.request(8'd20, False);
    step <= 2;
  endrule

  rule pendingOffset (step == 2);
    if (!dut.busy) begin
      $display("case 1: the request was not accepted as pending work");
      $finish(1);
    end
    if (dut.boostCount != 0 || dut.offsetCount != 0) begin
      $display("case 1: no rule may fire in the arrival cycle of a request");
      $finish(1);
    end
    step <= 3;
  endrule

  rule finalOffset (step == 3);
    if (dut.result != 8'd25 || dut.busy) begin
      $display("case 1: a plain request must add the offset, not boost");
      $finish(1);
    end
    if (dut.offsetCount != 1 || dut.boostCount != 0) begin
      $display("case 1: a plain request must be served by the offset rule alone");
      $finish(1);
    end
    step <= 4;
  endrule

  rule startBoost (step == 4);
    dut.request(8'd20, True);
    step <= 5;
  endrule

  rule pendingBoost (step == 5);
    if (!dut.busy) begin
      $display("case 2: the request was not accepted as pending work");
      $finish(1);
    end
    step <= 6;
  endrule

  rule finalBoost (step == 6);
    if (dut.result != 8'd40 || dut.busy) begin
      $display("case 2: a boosted request must double, not add the offset");
      $finish(1);
    end
    if (dut.boostCount != 1 || dut.offsetCount != 1) begin
      $display("case 2: a boosted request must be served by the boost rule alone");
      $finish(1);
    end
    step <= 7;
  endrule

  rule startWrapBoost (step == 7);
    dut.request(8'hc8, True);
    step <= 8;
  endrule

  rule pendingWrapBoost (step == 8);
    if (dut.result != 8'd40 || !dut.busy) begin
      $display("case 3: the previous result changed before the new transition");
      $finish(1);
    end
    step <= 9;
  endrule

  rule finalWrapBoost (step == 9);
    if (dut.result != 8'h90 || dut.busy) begin
      $display("case 3: boosting did not wrap in eight bits");
      $finish(1);
    end
    if (dut.boostCount != 2 || dut.offsetCount != 1) begin
      $display("case 3: a boosted request must be served by the boost rule alone");
      $finish(1);
    end
    step <= 10;
  endrule

  rule startWrapOffset (step == 10);
    dut.request(8'hfe, False);
    step <= 11;
  endrule

  rule pendingWrapOffset (step == 11);
    if (dut.result != 8'h90 || !dut.busy) begin
      $display("case 4: the previous result changed before the new transition");
      $finish(1);
    end
    step <= 12;
  endrule

  rule finalWrapOffset (step == 12);
    if (dut.result != 8'd3 || dut.busy) begin
      $display("case 4: the offset did not wrap in eight bits");
      $finish(1);
    end
    if (dut.offsetCount != 2 || dut.boostCount != 2) begin
      $display("case 4: a plain request must be served by the offset rule alone");
      $finish(1);
    end
    step <= 13;
  endrule

  rule startZeroBoost (step == 13);
    dut.request(8'd0, True);
    step <= 14;
  endrule

  rule finalZeroBoost (step == 15);
    if (dut.result != 8'd0 || dut.busy) begin
      $display("case 5: boosting zero must clear the previous result");
      $finish(1);
    end
    if (dut.boostCount != 3 || dut.offsetCount != 2) begin
      $display("case 5: a boosted request must be served by the boost rule alone");
      $finish(1);
    end
    step <= 16;
  endrule

  rule startZeroOffset (step == 16);
    dut.request(8'd0, False);
    step <= 17;
  endrule

  rule finalZeroOffset (step == 18);
    if (dut.result != 8'd5 || dut.busy) begin
      $display("case 6: a plain zero request must still add the offset");
      $finish(1);
    end
    if (dut.offsetCount != 3 || dut.boostCount != 3) begin
      $display("case 6: a plain request must be served by the offset rule alone");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule

  rule waitStep (step == 14 || step == 17);
    step <= step + 1;
  endrule
endmodule

endpackage
