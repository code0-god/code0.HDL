package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  WidthAdapter dut <- mkWidthAdapter;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkFiveZero (step == 0);
    if (dut.width5(5'h00) != 8'd5) begin
      $display("adapter did not derive width 5 from the type");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkFiveOnes (step == 1);
    if (dut.width5(5'h1f) != 8'd5) begin
      $display("adapter made width 5 depend on the value");
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkSeventeenZero (step == 2);
    if (dut.width17(17'h00000) != 8'd17) begin
      $display("adapter did not derive width 17 from the type");
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkSeventeenOnes (step == 3);
    if (dut.width17(17'h1ffff) != 8'd17) begin
      $display("adapter made width 17 depend on the value");
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkThirtyOneZero (step == 4);
    if (dut.width31(31'h00000000) != 8'd31) begin
      $display("adapter did not derive width 31 from the type");
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkThirtyOneOnes (step == 5);
    if (dut.width31(31'h7fffffff) != 8'd31) begin
      $display("adapter made width 31 depend on the value");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
