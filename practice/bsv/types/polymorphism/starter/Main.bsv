package Main;

function Bit#(n) bitsOf(t value) provisos (Bits#(t, n));
  // TODO: obtain the canonical bit representation promised by Bits.
  Bit#(n) encoded = ?;
  return encoded;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%b", bitsOf(4'ha));
    $finish(0);
  endrule
endmodule

endpackage
