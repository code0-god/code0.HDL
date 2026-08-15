package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  ScalarAdapter dut <- mkScalarAdapter;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule checkWide (step == 0);
    if (dut.encode(32'h1234) != 8'h34) begin
      $display("adapter kept the wrong bits for 0x1234");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkNarrow (step == 1);
    if (dut.encode(32'h000000ab) != 8'hab) begin
      $display("adapter changed an in-range value");
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkHighBits (step == 2);
    if (dut.encode(32'hffff0102) != 8'h02) begin
      $display("adapter did not preserve the low byte");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
