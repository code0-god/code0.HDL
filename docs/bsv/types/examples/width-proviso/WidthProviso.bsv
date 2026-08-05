package WidthProviso;

// m is not a free choice. The proviso pins it to n + 4, so the return width
// is computed from the argument rather than written down.
function Bit#(m) pad0101(Bit#(n) x) provisos (Add#(n, 4, m));
  return { x, 4'b0101 };
endfunction

(* synthesize *)
module mkTop(Empty);

  rule show;
    Bit#(4) nibble = 4'b1100;
    Bit#(2) pair   = 2'b11;

    // n is 4 on the first call and 2 on the second, so m is 8 and then 6.
    Bit#(8) widened = pad0101(nibble);
    Bit#(6) shorter = pad0101(pair);

    $display("pad0101(%b) = %b", nibble, widened);
    $display("pad0101(%b)   = %b", pair, shorter);
    $finish(0);
  endrule

endmodule

endpackage
