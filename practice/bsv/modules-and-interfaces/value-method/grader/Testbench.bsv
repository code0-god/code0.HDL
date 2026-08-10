package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  Counter counter <- mkCounter;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule loadZero (step == 0);
    counter.set(8'h00);
    step <= 1;
  endrule

  rule checkZero (step == 1);
    if (counter.value != 8'h00) begin
      $display("zero state failed");
      $finish(1);
    end
    counter.set(8'h2a);
    step <= 2;
  endrule

  rule checkMiddle (step == 2);
    if (counter.value != 8'h2a) begin
      $display("middle state failed");
      $finish(1);
    end
    counter.set(8'hff);
    step <= 3;
  endrule

  rule checkHigh (step == 3);
    if (counter.value != 8'hff) begin
      $display("high state failed");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
