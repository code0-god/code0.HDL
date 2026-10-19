package Directives;

// A macro with a formal argument. The invocation substitutes the actual text.
`define DOUBLE(value) ((value) + (value))
`define USE_FEATURE

(* synthesize *)
module mkTop(Empty);

  Bit#(8) doubled = `DOUBLE(8'd6);

  // Only the branch whose condition holds reaches the compiler.
`ifdef USE_FEATURE
  Bit#(8) selected = 8'hA5;
`else
  Bit#(8) selected = 8'h5A;
`endif

  rule show;
    $display("DOUBLE(8'd6) = %0d", doubled);
    $display("selected     = %h", selected);
    $finish(0);
  endrule

endmodule

endpackage
