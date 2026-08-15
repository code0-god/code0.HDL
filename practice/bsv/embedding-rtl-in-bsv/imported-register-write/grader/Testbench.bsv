package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  RegisterWriter dut <- mkRegisterWriter;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule loadFirst (step == 0);
    dut.load(8'h5a);
    step <= 1;
  endrule

  rule checkFirst (step == 1);
    if (dut.read != 8'h5a) begin
      $display("wrapper did not forward the first write");
      $finish(1);
    end
    dut.load(8'ha6);
    step <= 2;
  endrule

  rule checkSecond (step == 2);
    if (dut.read != 8'ha6) begin
      $display("wrapper did not forward the second write");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
