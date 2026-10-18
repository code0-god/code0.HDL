package Main;

function Bit#(4) selectOp(Bit#(2) sel, Bit#(4) a, Bit#(4) b);
  case (sel)
    2'd0: return a & b;
    2'd1: return a | b;
    2'd2: return a ^ b;
    default: return ~(a | b);
  endcase
endfunction

endpackage
