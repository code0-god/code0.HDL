package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  RegisterReader dut <- mkRegisterReader;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule loadFirst (step == 0);
    dut.load(8'h6b);
    step <= 1;
  endrule

  rule checkFirst (step == 1);
    if (dut.read != 8'h6b) begin
      $display("wrapper hid the first imported value");
      $finish(1);
    end
    dut.load(8'hc3);
    step <= 2;
  endrule

  rule checkSecond (step == 2);
    if (dut.read != 8'hc3) begin
      $display("wrapper hid the second imported value");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
