package TypeSize;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // SizeOf#(T) is a type, not a number. valueOf brings it down to an Integer.
    $display("Bool     occupies %0d bit(s)", valueOf(SizeOf#(Bool)));
    $display("Bit#(12) occupies %0d bit(s)", valueOf(SizeOf#(Bit#(12))));
    $display("UInt#(5) occupies %0d bit(s)", valueOf(SizeOf#(UInt#(5))));
    $finish(0);
  endrule

endmodule

endpackage
