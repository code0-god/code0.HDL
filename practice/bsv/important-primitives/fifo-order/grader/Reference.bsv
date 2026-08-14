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
    queue.deq;
    return queue.first;
  endmethod
endmodule

endpackage
