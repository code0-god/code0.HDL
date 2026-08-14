package Main;

interface FrameSplitter;
  method Tuple2#(Bit#(4), Bit#(8)) fields(Bit#(12) frame);
endinterface

module mkFrameSplitter(FrameSplitter);
  method Tuple2#(Bit#(4), Bit#(8)) fields(Bit#(12) frame);
    return split(frame);
  endmethod
endmodule

endpackage
