package Main;

import FIFOF::*;

interface ElasticQueue;
  method Action enq(Bit#(8) value);
  method ActionValue#(Bit#(8)) deq;
  method Bool canEnq;
  method Bool canDeq;
endinterface

module mkElasticQueue(ElasticQueue);
  FIFOF#(Bit#(8)) queue <- mkSizedFIFOF(2);

  method Action enq(Bit#(8) value);
    queue.enq(value);
  endmethod

  method ActionValue#(Bit#(8)) deq;
    queue.deq;
    return queue.first;
  endmethod

  method Bool canEnq = queue.notFull;
  method Bool canDeq = queue.notEmpty;
endmodule

endpackage
