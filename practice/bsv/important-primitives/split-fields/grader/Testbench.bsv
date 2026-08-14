package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  FrameSplitter dut <- mkFrameSplitter;
  Reg#(UInt#(2)) step <- mkReg(0);

  rule checkFirst (step == 0);
    match {.kindA, .payloadA} = dut.fields(12'ha5c);
    if (kindA != 4'ha || payloadA != 8'h5c) begin
      $display("first frame was split at the wrong boundary");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkSecond (step == 1);
    match {.kindB, .payloadB} = dut.fields(12'h17e);
    if (kindB != 4'h1 || payloadB != 8'h7e) begin
      $display("second frame was split at the wrong boundary");
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkThird (step == 2);
    match {.kindC, .payloadC} = dut.fields(12'hf00);
    if (kindC != 4'hf || payloadC != 8'h00) begin
      $display("third frame was split at the wrong boundary");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
