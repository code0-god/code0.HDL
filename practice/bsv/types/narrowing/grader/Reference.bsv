package Main;

function Bit#(4) lowNibble(Bit#(8) value);
  return value[3:0];
endfunction

endpackage
