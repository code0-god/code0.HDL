// A 4-bit operation selector: sel picks which operation of a and b drives y.
module select_op (
  input      [1:0] sel,
  input      [3:0] a,
  input      [3:0] b,
  output reg [3:0] y
);
  always @* begin
    case (sel)
      2'd0: y = a & b;
      2'd1: y = a | b;
      2'd2: y = a ^ b;
      default: y = ~(a | b);
    endcase
  end
endmodule
