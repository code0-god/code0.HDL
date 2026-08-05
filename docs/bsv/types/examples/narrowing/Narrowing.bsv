package Narrowing;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // Five bits into a four-bit variable: rejected before any circuit exists.
    Bit#(4) narrow = 5'b10101;
    $display("%b", narrow);
    $finish(0);
  endrule

endmodule

endpackage
