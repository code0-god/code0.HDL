package Polymorphism;

// One definition, no concrete type in it. The proviso is what makes the body
// legal: pack is defined only on types in the Bits class, and Bits#(t, n)
// also names their width n, which is where the return type gets its width.
function Bit#(n) bitsOf(t x) provisos (Bits#(t, n));
  return pack(x);
endfunction

(* synthesize *)
module mkTop(Empty);

  rule show;
    Bool     flag   = True;
    UInt#(3) reading = 5;
    Bit#(4)  nibble = 4'b1010;

    // Three calls, three different t. Each call site settles it alone, and
    // the returned width follows from that type.
    $display("Bool     -> %b", bitsOf(flag));
    $display("UInt#(3) -> %b", bitsOf(reading));
    $display("Bit#(4)  -> %b", bitsOf(nibble));
    $finish(0);
  endrule

endmodule

endpackage
