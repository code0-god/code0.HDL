package Main;

function Bit#(8) lowNibbleOf(Bit#(8) value);
  Bit#(8) mask = 8'h0f;
  return value & mask;
endfunction

endpackage
