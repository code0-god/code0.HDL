package Polymorphism;

// No concrete type here. The proviso supplies pack and names the width n.
function Bit#(n) bitsOf(t x) provisos (Bits#(t, n));
  return pack(x);
endfunction

(* synthesize *)
module mkTop(Empty);

  rule show;
    Bool     flag   = True;
    UInt#(3) reading = 5;
    Bit#(4)  nibble = 4'b1010;

    // Each call site settles t on its own, and the width follows from it.
    $display("Bool     -> %b", bitsOf(flag));
    $display("UInt#(3) -> %b", bitsOf(reading));
    $display("Bit#(4)  -> %b", bitsOf(nibble));
    $finish(0);
  endrule

endmodule

endpackage
