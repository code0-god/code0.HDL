package Main;

function Bit#(16) literalConstant(Bit#(2) selector);
  // TODO: write 42 as a 16-bit decimal literal.
  Bit#(16) decimal = ?;
  // TODO: write the same 42 as a 16-bit octal literal.
  Bit#(16) octal = ?;
  // TODO: write 48879 as a 16-bit hexadecimal literal.
  Bit#(16) hex = ?;
  // TODO: fill every bit of the 16-bit context with ones.
  Bit#(16) ones = ?;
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
    $display("expected  002a      002a     beef      ffff");
    $finish(0);
  endrule
endmodule

endpackage
