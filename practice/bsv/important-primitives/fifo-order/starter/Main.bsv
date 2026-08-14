package Main;

import FIFO::*;

interface ByteQueue;
  method Action enq(Bit#(8) value);
  method ActionValue#(Bit#(8)) deq;
endinterface

module mkByteQueue(ByteQueue);
  FIFO#(Bit#(8)) queue <- mkSizedFIFO(2);

  method Action enq(Bit#(8) value);
    queue.enq(value);
  endmethod

  method ActionValue#(Bit#(8)) deq;
    // TODO: return the oldest entry and remove that same entry.
    noAction;
    return 0;
  endmethod
endmodule

(* synthesize *)
module mkTop(Empty);
  ByteQueue queue <- mkByteQueue;
  Reg#(UInt#(3)) step <- mkReg(0);

  rule enqueueFirst (step == 0);
    queue.enq(8'h12);
    step <= 1;
  endrule

  rule enqueueSecond (step == 1);
    queue.enq(8'h34);
    step <= 2;
  endrule

  rule dequeueFirst (step == 2);
    let value <- queue.deq;
    $display("first = %h", value);
    step <= 3;
  endrule

  rule dequeueSecond (step == 3);
    let value <- queue.deq;
    $display("second = %h", value);
    $finish(0);
  endrule
endmodule

endpackage
