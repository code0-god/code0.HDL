package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(11)) step <- mkReg(0);

  // One input combination per cycle: step[9:8] is sel, step[7:4] is a, and
  // step[3:0] is b, so 1024 cycles cover every combination.
  rule check (step < 1024);
    Bit#(2) sel = step[9:8];
    Bit#(4) a = step[7:4];
    Bit#(4) b = step[3:0];
    Bit#(4) expected = case (sel)
      2'd0: (a & b);
      2'd1: (a | b);
      2'd2: (a ^ b);
      default: ~(a | b);
    endcase;
    let actual = dut.selectOp(sel, a, b);
    if (actual != expected) begin
      $display("selectOp(sel = %0d, a = %b, b = %b): expected %b, got %b",
               sel, a, b, expected, actual);
      $finish(1);
    end
    step <= step + 1;
  endrule

  rule finishRun (step == 1024);
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
