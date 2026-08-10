package Main;

function Bit#(8) valueOrZero(Maybe#(Bit#(8)) value);
  case (value) matches
    tagged Valid .payload: return payload;
    tagged Invalid: return 8'h00;
  endcase
endfunction

endpackage
