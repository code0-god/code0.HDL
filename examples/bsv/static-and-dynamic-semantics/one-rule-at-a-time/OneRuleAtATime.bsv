package OneRuleAtATime;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(8)) x <- mkReg(0);
  Reg#(Bit#(8)) y <- mkReg(9);
  Reg#(Bit#(2)) cycle <- mkReg(0);

  // Both rules fire in cycle 0. copy reads x, and incr writes x.
  rule copy (cycle == 0);
    y <= x;
  endrule

  rule incr (cycle == 0);
    x <= x + 1;
  endrule

  rule advance;
    cycle <= cycle + 1;
  endrule

  rule show (cycle == 1);
    $display("x=%0d y=%0d", x, y);
    $finish(0);
  endrule
endmodule

endpackage
