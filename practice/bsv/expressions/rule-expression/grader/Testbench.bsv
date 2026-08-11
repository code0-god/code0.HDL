package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(UInt#(4)) step <- mkReg(0);

  rule advance;
    step <= step + 1;
  endrule

  rule checkRamp (step <= 6);
    UInt#(4) expectedLower = step < 3 ? step : 3;
    UInt#(4) expectedUpper = step < 6 ? step : 6;
    if (dut.lower != expectedLower || dut.upper != expectedUpper) begin
      $display("installed rules did not advance to their bounds");
      $finish(1);
    end
  endrule

  rule checkHeld (step > 6 && step < 11);
    if (dut.lower != 3 || dut.upper != 6) begin
      $display("installed rules did not hold their exact bounds");
      $finish(1);
    end
  endrule

  rule finishRun (step == 11);
    if (dut.lower != 3 || dut.upper != 6) begin
      $display("installed rules left their exact bounds");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
