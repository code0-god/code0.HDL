package Main;

function Bit#(16) literalConstant(Bit#(2) selector);
  // TODO: correct the decimal binding after checking its numeric value.
  Bit#(16) decimal = 16'd41;
  // TODO: convert the target value before choosing octal digits.
  Bit#(16) octal = 16'o42;
  // TODO: restore the full value instead of widening a short hex literal.
  Bit#(16) hex = zeroExtend(8'hbe);
  // TODO: use the surrounding width to produce one in every bit.
  Bit#(16) ones = 16'd1;
  case (selector)
    2'd0: return decimal;
    2'd1: return octal;
    2'd2: return hex;
    default: return ones;
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("decimal=%h octal=%h hex=%h ones=%h",
             literalConstant(2'd0),
             literalConstant(2'd1),
             literalConstant(2'd2),
             literalConstant(2'd3));
    $finish(0);
  endrule
endmodule

endpackage
