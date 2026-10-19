// Average of two W-bit values, computed at two different widths.
module average #(parameter W = 8) (
  input  [W-1:0] a,
  input  [W-1:0] b,
  output [W-1:0] avg_short,
  output [W-1:0] avg_full,
  output [W:0]   total
);
  // Every operand here is W bits, so the carry of a + b is lost.
  assign avg_short = (a + b) >> 1;
  // One W+1-bit operand widens the whole expression.
  assign avg_full  = ({1'b0, a} + b) >> 1;
  // A W+1-bit target also widens the addition.
  assign total     = a + b;
endmodule
