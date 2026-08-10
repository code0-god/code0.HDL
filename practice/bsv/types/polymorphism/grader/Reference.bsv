package Main;

function Bit#(n) bitsOf(t value) provisos (Bits#(t, n));
  return pack(value);
endfunction

endpackage
