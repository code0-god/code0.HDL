package TypeSynonym;

// A type synonym names an existing type. It introduces no new type:
// Byte and Bit#(8) are interchangeable everywhere.
typedef Bit#(8) Byte;

// A synonym may take parameters, which makes it polymorphic.
typedef Bit#(TAdd#(n, 1)) Wider#(numeric type n);

(* synthesize *)
module mkTop(Empty);

  rule show;
    Byte    named = 8'd200;
    Bit#(8) raw   = named;      // no conversion: the two types are the same
    Wider#(4) five = 5'b10011;

    $display("Byte        = %0d", named);
    $display("Bit#(8)     = %0d", raw);
    $display("Wider#(4)   = %b", five);
    $display("SizeOf Byte = %0d", valueOf(SizeOf#(Byte)));
    $finish(0);
  endrule

endmodule

endpackage
