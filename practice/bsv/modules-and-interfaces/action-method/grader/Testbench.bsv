package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  Counter counter <- mkCounter;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule firstBump (step == 0);
    counter.bump;
    step <= 1;
  endrule

  rule checkOne (step == 1);
    if (counter.value != 8'h01) begin
      $display("first bump failed");
      $finish(1);
    end
    counter.bump;
    step <= 2;
  endrule

  rule checkTwo (step == 2);
    if (counter.value != 8'h02) begin
      $display("second bump failed");
      $finish(1);
    end
    counter.bump;
    step <= 3;
  endrule

  rule checkThree (step == 3);
    if (counter.value != 8'h03) begin
      $display("third bump failed");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
