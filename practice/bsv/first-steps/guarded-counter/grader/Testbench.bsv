package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  GuardedCounter counter <- mkGuardedCounter;
  Reg#(Bit#(6)) step <- mkReg(0);

  rule advance;
    step <= step + 1;
  endrule

  // The default limit of five must be reached and held, never passed.
  rule defaultRamp (step < 5);
    if (counter.value != step[3:0]) begin
      $display("case 1: the counter did not advance one step per cycle");
      $finish(1);
    end
  endrule

  rule defaultHeld (step >= 5 && step < 8);
    if (counter.value != 5 || !counter.atLimit) begin
      $display("case 1: the counter did not stop at its limit");
      $finish(1);
    end
  endrule

  // Restarting with a smaller limit must stop earlier, not run on.
  rule restartSmall (step == 8);
    counter.setLimit(4'd2);
  endrule

  rule smallRamp (step == 9);
    if (counter.value != 0 || counter.atLimit) begin
      $display("case 2: the counter did not restart at zero");
      $finish(1);
    end
  endrule

  rule smallStepped (step == 10);
    if (counter.value != 1) begin
      $display("case 2: the counter did not advance below its limit");
      $finish(1);
    end
  endrule

  rule smallHeld (step > 10 && step < 15);
    if (counter.value != 2 || !counter.atLimit) begin
      $display("case 2: the counter passed its smaller limit");
      $finish(1);
    end
  endrule

  // A zero limit must keep the counter completely still.
  rule restartZero (step == 15);
    counter.setLimit(4'd0);
  endrule

  rule zeroHeld (step > 15 && step < 20);
    if (counter.value != 0 || !counter.atLimit) begin
      $display("case 3: the counter moved even though its limit was zero");
      $finish(1);
    end
  endrule

  rule checkZeroLimit (step == 20);
    if (counter.value != 0 || !counter.atLimit) begin
      $display("case 3: the counter did not settle at a zero limit");
      $finish(1);
    end
  endrule

  rule restartMaximum (step == 21);
    counter.setLimit(4'd15);
  endrule

  // The largest representable limit must be reached without wrapping to zero.
  rule maximumRamp (step > 21 && step < 37);
    if (counter.value != truncate(step - 22) || counter.atLimit) begin
      $display("case 4: the counter did not advance toward its maximum limit");
      $finish(1);
    end
  endrule

  rule maximumReached (step == 37);
    if (counter.value != 15 || !counter.atLimit) begin
      $display("case 4: the counter did not reach its maximum limit");
      $finish(1);
    end
  endrule

  rule maximumHeld (step > 37 && step < 41);
    if (counter.value != 15 || !counter.atLimit) begin
      $display("case 4: the counter wrapped after reaching its maximum limit");
      $finish(1);
    end
  endrule

  rule finishRun (step == 41);
    if (counter.value != 15 || !counter.atLimit) begin
      $display("case 4: the counter did not hold its maximum limit");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
