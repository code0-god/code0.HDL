package Main;

function Bit#(4) decodeSmall(Bit#(8) instruction);
  case (instruction) matches
    8'b1010_???? &&& (instruction[3:0] < 10): return instruction[3:0];
    default: return 0;
  endcase
endfunction

endpackage
