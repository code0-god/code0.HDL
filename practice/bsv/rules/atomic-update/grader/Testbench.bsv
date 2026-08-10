package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  AtomicPair pair <- mkAtomicUpdate;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule loadFirst (step == 0);
    pair.load(1, 9);
    step <= 1;
  endrule

  rule startFirst (step == 1);
    if (pair.left != 1 || pair.right != 9) begin
      $display("first pair did not load");
      $finish(1);
    end
    pair.start;
    step <= 2;
  endrule

  rule checkFirstEntryState (step == 2);
    if (pair.left != 1 || pair.right != 9) begin
      $display("swap occurred before the update rule");
      $finish(1);
    end
    step <= 3;
  endrule

  rule loadSecond (step == 3);
    if (pair.left != 9 || pair.right != 1) begin
      $display("first update did not swap both old values");
      $finish(1);
    end
    pair.load(3, 12);
    step <= 4;
  endrule

  rule startSecond (step == 4);
    if (pair.left != 3 || pair.right != 12) begin
      $display("second pair did not load");
      $finish(1);
    end
    pair.start;
    step <= 5;
  endrule

  rule checkSecondEntryState (step == 5);
    if (pair.left != 3 || pair.right != 12) begin
      $display("second swap occurred before the update rule");
      $finish(1);
    end
    step <= 6;
  endrule

  rule checkSecondUpdate (step == 6);
    if (pair.left != 12 || pair.right != 3) begin
      $display("second update did not use both old values");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
