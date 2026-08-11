package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkReset (step == 0);
    if (dut.resetPriority != 3) begin
      $display("Reset: expected 3, got %0d", dut.resetPriority);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkRead (step == 1);
    if (dut.readPriority != 1) begin
      $display("Read: expected 1, got %0d", dut.readPriority);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkRefresh (step == 2);
    if (dut.refreshPriority != 0) begin
      $display("Refresh: expected 0, got %0d", dut.refreshPriority);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkWrite (step == 3);
    if (dut.writePriority != 2) begin
      $display("Write: expected 2, got %0d", dut.writePriority);
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkFalse (step == 4);
    if (dut.falsePriority != 0) begin
      $display("False: expected 0, got %0d", dut.falsePriority);
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkTrue (step == 5);
    if (dut.truePriority != 3) begin
      $display("True: expected 3, got %0d", dut.truePriority);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
