package MatchAssignment;

function Bit#(8) joinFields(Tuple2#(Bit#(4), Bit#(4)) fields);
  // Match assignment introduces both tuple fields for later statements.
  match {.upper, .lower} = fields;
  return { upper, lower };
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("joined=%02h", joinFields(tuple2(4'ha, 4'h5)));
    $finish(0);
  endrule
endmodule

endpackage
