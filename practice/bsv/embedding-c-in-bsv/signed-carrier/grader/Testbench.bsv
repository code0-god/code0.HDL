package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  SignedAdapter dut <- mkSignedAdapter;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule checkMinusOne (step == 0);
    if (dut.encode(-1) != 32'hffffffff) begin
      $display("adapter lost the packed bits for -1");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkNegative (step == 1);
    if (dut.encode(-7) != 32'hfffffff9) begin
      $display("adapter lost the packed bits for -7");
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkPositive (step == 2);
    if (dut.encode(9) != 32'h00000009) begin
      $display("adapter changed a positive value");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
