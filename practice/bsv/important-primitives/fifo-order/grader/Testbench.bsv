package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  ByteQueue dut <- mkByteQueue;
  Reg#(UInt#(3)) step <- mkReg(0);

  rule enqueueFirst (step == 0);
    dut.enq(8'h12);
    step <= 1;
  endrule

  rule enqueueSecond (step == 1);
    dut.enq(8'he7);
    step <= 2;
  endrule

  rule dequeueFirst (step == 2);
    let value <- dut.deq;
    if (value != 8'h12) begin
      $display("FIFO did not return its oldest entry first");
      $finish(1);
    end
    step <= 3;
  endrule

  rule dequeueSecond (step == 3);
    let value <- dut.deq;
    if (value != 8'he7) begin
      $display("FIFO did not remove the first entry");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
