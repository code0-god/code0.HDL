package Main;

interface FrameSplitter;
  method Tuple2#(Bit#(4), Bit#(8)) fields(Bit#(12) frame);
endinterface

module mkFrameSplitter(FrameSplitter);
  method Tuple2#(Bit#(4), Bit#(8)) fields(Bit#(12) frame);
    // TODO: use split so the result type determines both field widths.
    return tuple2(0, 0);
  endmethod
endmodule

(* synthesize *)
module mkTop(Empty);
  FrameSplitter splitter <- mkFrameSplitter;

  rule show;
    match {.kind, .payload} = splitter.fields(12'ha5c);
    $display("kind = %h payload = %h", kind, payload);
    $finish(0);
  endrule
endmodule

endpackage
