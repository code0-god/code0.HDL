package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  IntroCounter counter <- mkIntroCounter;
  Reg#(Bit#(4)) cycle <- mkReg(0);

  rule advance;
    cycle <= cycle + 1;
  endrule

  rule checkCounting (cycle < 5);
    if (counter.value != cycle) begin
      $display("the counter did not advance one step per cycle");
      $finish(1);
    end
    if (!counter.counting) begin
      $display("the counter stopped before reaching its bound");
      $finish(1);
    end
  endrule

  rule checkHeld (cycle >= 5 && cycle < 9);
    if (counter.value != 5) begin
      $display("the counter did not hold its value at the bound");
      $finish(1);
    end
    if (counter.counting) begin
      $display("the counter still reports counting after the bound");
      $finish(1);
    end
  endrule

  rule finishRun (cycle == 9);
    if (counter.value != 5 || counter.counting) begin
      $display("the counter did not settle at the bound");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
