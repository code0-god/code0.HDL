package FIFOOrder;

import FIFO::*;

(* synthesize *)
module mkTop(Empty);
  FIFO#(Bit#(8)) queue <- mkSizedFIFO(2);
  Reg#(UInt#(3)) step <- mkReg(0);

  rule enqueueFirst (step == 0);
    queue.enq(8'h12);
    step <= 1;
  endrule

  rule enqueueSecond (step == 1);
    queue.enq(8'h34);
    step <= 2;
  endrule

  // first reads the oldest entry and deq removes that same entry.
  rule dequeueFirst (step == 2);
    $display("first=%h", queue.first);
    queue.deq;
    step <= 3;
  endrule

  rule dequeueSecond (step == 3);
    $display("second=%h", queue.first);
    queue.deq;
    $finish(0);
  endrule
endmodule

endpackage
