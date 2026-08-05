package Signedness;

(* synthesize *)
module mkTop(Empty);

  rule show;
    Bit#(4) raw = 4'b1101;

    // The same four bits, read under two types. unpack is what reinterprets
    // them; it moves no wires.
    UInt#(4) asUnsigned = unpack(raw);
    Int#(4)  asSigned   = unpack(raw);

    $display("raw         = %b", raw);
    $display("as UInt#(4) = %0d", asUnsigned);
    $display("as Int#(4)  = %0d", asSigned);
    $finish(0);
  endrule

endmodule

endpackage
