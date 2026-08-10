package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.valueOrZero(tagged Valid 8'h00);
    if (actual != 8'h00) begin
      $display("zero payload failed");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkValid (step == 1);
    let actual = dut.valueOrZero(tagged Valid 8'ha5);
    if (actual != 8'ha5) begin
      $display("valid payload failed");
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkInvalid (step == 2);
    let actual = dut.valueOrZero(tagged Invalid);
    if (actual != 8'h00) begin
      $display("invalid value failed");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
