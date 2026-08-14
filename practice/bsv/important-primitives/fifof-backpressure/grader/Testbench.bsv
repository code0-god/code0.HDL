package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  ElasticQueue dut <- mkElasticQueue;
  Reg#(UInt#(3)) step <- mkReg(0);

  rule checkEmpty (step == 0);
    if (!dut.canEnq || dut.canDeq) begin
      $display("empty FIFOF reported the wrong availability");
      $finish(1);
    end
    dut.enq(8'haa);
    step <= 1;
  endrule

  rule checkOne (step == 1);
    if (!dut.canEnq || !dut.canDeq) begin
      $display("partly occupied FIFOF reported the wrong availability");
      $finish(1);
    end
    dut.enq(8'h55);
    step <= 2;
  endrule

  rule checkFull (step == 2);
    if (dut.canEnq || !dut.canDeq) begin
      $display("full FIFOF reported the wrong availability");
      $finish(1);
    end
    let value <- dut.deq;
    if (value != 8'haa) begin
      $display("FIFOF changed entry order");
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkAfterDeq (step == 3);
    if (!dut.canEnq || !dut.canDeq) begin
      $display("FIFOF did not expose capacity after dequeue");
      $finish(1);
    end
    let value <- dut.deq;
    if (value != 8'h55) begin
      $display("FIFOF removed the wrong remaining entry");
      $finish(1);
    end
    step <= 4;
  endrule

  rule finish (step == 4);
    if (!dut.canEnq || dut.canDeq) begin
      $display("drained FIFOF reported the wrong availability");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
