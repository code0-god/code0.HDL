package Main;

function Bit#(8) joinFields(Tuple2#(Bit#(4), Bit#(4)) fields);
  // TODO: bind the tuple fields to upper and lower with match assignment.
  return 8'h00;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("joined = %02h", joinFields(tuple2(4'ha, 4'h5)));
    $finish(0);
  endrule
endmodule

endpackage
