package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  QueuedConsumer dut <- mkQueuedConsumer;
  Reg#(Bit#(3)) step <- mkReg(0);
  Reg#(Bool) overflowAccepted <- mkReg(False);

  rule fillFirst (step == 0);
    dut.put(8'h7c);
    step <= 1;
  endrule

  rule fillSecond (step == 1);
    dut.put(8'h33);
    step <= 2;
  endrule

  rule attemptOverflow (step == 2);
    dut.put(8'hee);
    overflowAccepted <= True;
  endrule

  rule advancePastFull (step == 2);
    step <= 3;
  endrule

  rule start (step == 3);
    dut.start;
    step <= 4;
  endrule

  rule checkFirst (step == 4 && dut.done);
    if (overflowAccepted) begin
      $display("full queue accepted another value");
      $finish(1);
    end
    if (dut.result != 8'h7c) begin
      $display("consumer changed the queued value");
      $finish(1);
    end
    dut.start;
    step <= 5;
  endrule

  rule checkSecond (step == 5 && dut.done);
    if (dut.result != 8'h33) begin
      $display("consumer changed the second queued value");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
