package TypeSize;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // SizeOf#(T) is a numeric type, not a number, so it cannot be printed.
    // valueOf brings it down to an Integer that $display can take.
    $display("Bool     occupies %0d bit(s)", valueOf(SizeOf#(Bool)));
    $display("Bit#(12) occupies %0d bit(s)", valueOf(SizeOf#(Bit#(12))));
    $display("UInt#(5) occupies %0d bit(s)", valueOf(SizeOf#(UInt#(5))));
    $finish(0);
  endrule

endmodule

endpackage
