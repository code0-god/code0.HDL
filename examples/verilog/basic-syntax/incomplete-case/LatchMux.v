// The case has no branch for sel = 3 and no default.
module mux4_missing (
  input      [1:0] sel,
  input            a, b, c, d,
  output reg       y
);
  always @* begin
    case (sel)
      2'd0: y = a;
      2'd1: y = b;
      2'd2: y = c;
    endcase
  end
endmodule
