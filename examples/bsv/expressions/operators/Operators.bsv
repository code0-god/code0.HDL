package Operators;

(* synthesize *)
module mkTop(Empty);
  // Registers hold the operands, so bsc builds the operators as logic instead of folding constants.
  Reg#(UInt#(8)) a <- mkReg(200);
  Reg#(UInt#(8)) b <- mkReg(100);
  Reg#(UInt#(8)) zero <- mkReg(0);
  Reg#(Bit#(8)) pattern <- mkReg(8'hf0);
  Reg#(UInt#(3)) k <- mkReg(2);

  rule show;
    // The same eight bits read as an unsigned and as a signed number.
    UInt#(8) u = unpack(pattern);
    Int#(8) s = unpack(pattern);

    // + - * keep the operand width and wrap; unsignedMul keeps the full product.
    $display("wrap:   a+b=%0d  0-1=%0d  a*b=%0d  unsignedMul=%0d",
             a + b, zero - 1, a * b, unsignedMul(a, b));
    // >> fills with zeros on UInt and copies the sign bit on Int; << always fills with zeros.
    $display("shift:  u=%0d u>>k=%0d u<<k=%0d  s=%0d s>>k=%0d s<<k=%0d",
             u, u >> k, u << k, s, s >> k, s << k);
    // The same bits compared with the same literal: unsigned on UInt, signed on Int.
    $display("cmp:    u>100=%b  s>100=%b  s<0=%b", u > 100, s > 100, s < 0);
    // / truncates toward zero and % takes the sign of the dividend.
    $display("divide: u/7=%0d u%%7=%0d  s/7=%0d s%%7=%0d", u / 7, u % 7, s / 7, s % 7);
    // + binds tighter than <<, so the wrapped sum is shifted.
    $display("prec:   a+b<<1=%0d  a+(b<<1)=%0d", a + b << 1, a + (b << 1));
    $finish(0);
  endrule
endmodule

endpackage
