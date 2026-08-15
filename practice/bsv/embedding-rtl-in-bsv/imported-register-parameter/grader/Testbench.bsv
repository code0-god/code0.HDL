package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  InitializedRegister dut <- mkInitializedRegister;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule checkInitial (step == 0);
    if (dut.read != 8'h2a) begin
      $display("wrapper passed the wrong RTL init parameter");
      $finish(1);
    end
    dut.write(8'h6d);
    step <= 1;
  endrule

  rule checkWrite (step == 1);
    if (dut.read != 8'h6d) begin
      $display("wrapper did not preserve imported writes");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
