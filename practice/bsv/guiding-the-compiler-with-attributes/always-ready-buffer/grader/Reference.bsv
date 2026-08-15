package Main;

import FIFOF::*;

interface BufferedSink;
  method Action put(Bit#(8) value);
  method ActionValue#(Bit#(8)) take;
endinterface

module mkBufferedSink(BufferedSink);
  FIFOF#(Bit#(8)) entries <- mkSizedFIFOF(1);

  method Action put(Bit#(8) value);
    entries.enq(value);
  endmethod

  method ActionValue#(Bit#(8)) take;
    entries.deq;
    return entries.first;
  endmethod
endmodule

endpackage
