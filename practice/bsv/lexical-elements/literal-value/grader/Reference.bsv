package Main;

function Bit#(16) literalConstant(Bit#(2) selector);
  Bit#(16) decimal = 16'd42;
  Bit#(16) octal = 16'o52;
  Bit#(16) hex = 16'hbeef;
  Bit#(16) ones = '1;
  case (selector)
    2'd0: return decimal;
    2'd1: return octal;
    2'd2: return hex;
    default: return ones;
  endcase
endfunction

endpackage
