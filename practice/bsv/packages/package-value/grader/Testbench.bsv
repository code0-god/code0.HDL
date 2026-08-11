package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  Tally tally <- mkTally;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule checkStart (step == 0);
    if (tally.value != 8'h00) begin
      $display("value did not start at the private initial count");
      $finish(1);
    end
    tally.increment;
    step <= 1;
  endrule

  rule checkOne (step == 1);
    if (tally.value != 8'h01) begin
      $display("value did not follow the first increment");
      $finish(1);
    end
    tally.increment;
    step <= 2;
  endrule

  rule checkTwo (step == 2);
    if (tally.value != 8'h02) begin
      $display("value did not follow the second increment");
      $finish(1);
    end
    tally.increment;
    step <= 3;
  endrule

  rule checkThree (step == 3);
    if (tally.value != 8'h03) begin
      $display("value did not follow the third increment");
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkHeld (step == 4);
    if (tally.value != 8'h03) begin
      $display("value changed without an increment call");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
