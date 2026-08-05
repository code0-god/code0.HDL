package BitWidth;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // The number in Bit#(n) is the width, and it is part of the type.
    Bit#(4) nibble = 4'b1100;
    Bit#(8) octet  = 8'h3f;

    // Concatenation adds the widths, so the result type is fixed by the
    // operands rather than chosen here.
    Bit#(12) joined = { nibble, octet };

    $display("nibble = %b", nibble);
    $display("octet  = %b", octet);
    $display("joined = %b", joined);
    $finish(0);
  endrule

endmodule

endpackage
