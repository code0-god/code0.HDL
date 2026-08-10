package Main;

function Bit#(8) zeroExtendNibble(Bit#(4) value);
  return zeroExtend(value);
endfunction

endpackage
