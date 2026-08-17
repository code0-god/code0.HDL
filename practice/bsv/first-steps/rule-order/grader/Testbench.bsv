package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  RuleOrder unit <- mkRuleOrder;
  Reg#(Bit#(4)) cycle <- mkReg(0);

  rule advance;
    cycle <= cycle + 1;
  endrule

  // While fill owns the cycles, the running total grows 0, 1, 3, 6, 10.
  rule fillingPhase (cycle < 4);
    if (!unit.filling) begin
      $display("the collecting phase ended before four values were taken");
      $finish(1);
    end
    if (unit.emitted != 0) begin
      $display("a total was emitted before the collecting phase ended");
      $finish(1);
    end
  endrule

  rule totalOne (cycle == 1);
    if (unit.total != 1) begin
      $display("the first value was not accumulated");
      $finish(1);
    end
  endrule

  rule totalTwo (cycle == 2);
    if (unit.total != 3) begin
      $display("the second value was not accumulated");
      $finish(1);
    end
  endrule

  rule totalThree (cycle == 3);
    if (unit.total != 6) begin
      $display("the third value was not accumulated");
      $finish(1);
    end
  endrule

  // The handover cycle: fill has stopped and drain has not run yet.
  rule handover (cycle == 4);
    if (unit.filling) begin
      $display("the collecting phase did not end after four values");
      $finish(1);
    end
    if (unit.total != 10) begin
      $display("the fourth value was not accumulated");
      $finish(1);
    end
    if (unit.emitted != 0) begin
      $display("the total was emitted while fill still owned the cycle");
      $finish(1);
    end
  endrule

  // drain gets its own turn and moves the finished total across.
  rule drained (cycle == 5);
    if (unit.emitted != 10) begin
      $display("drain never took its turn after fill finished");
      $finish(1);
    end
    if (unit.total != 0) begin
      $display("drain did not clear the accumulator it consumed");
      $finish(1);
    end
  endrule

  rule finishRun (cycle == 6);
    if (unit.filling) begin
      $display("the collecting phase restarted on its own");
      $finish(1);
    end
    if (unit.emitted != 10) begin
      $display("the emitted total did not remain stable after drain");
      $finish(1);
    end
    if (unit.total != 0) begin
      $display("the drained accumulator did not remain empty");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
