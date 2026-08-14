package SplitVector;

function Tuple2#(Bit#(4), Bit#(8)) splitFrame(Bit#(12) frame);
  // The result widths determine where split divides the vector.
  return split(frame);
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    match {.kind, .payload} = splitFrame(12'ha5c);
    $display("kind=%h payload=%h", kind, payload);
    $finish(0);
  endrule
endmodule

endpackage
