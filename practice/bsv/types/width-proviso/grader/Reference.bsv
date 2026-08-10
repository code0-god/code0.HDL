package Main;

function Bit#(m) appendTag(Bit#(n) value) provisos (Add#(n, 4, m));
  return { value, 4'hd };
endfunction

endpackage
