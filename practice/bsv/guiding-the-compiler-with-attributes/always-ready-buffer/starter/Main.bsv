package Main;

import FIFOF::*;

interface BufferedSink;
  (* always_ready *)
  method Action put(Bit#(8) value);
  method ActionValue#(Bit#(8)) take;
endinterface

(* synthesize *)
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

(* synthesize *)
module mkTop(Empty);
  BufferedSink sink <- mkBufferedSink;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule fill (step == 0);
    sink.put(8'h5a);
    step <= 1;
  endrule

  rule drain (step == 1);
    let value <- sink.take;
    $display("buffered = %h", value);
    $finish(0);
  endrule
endmodule

endpackage
