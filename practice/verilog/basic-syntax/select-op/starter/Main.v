// A 4-bit operation selector: sel picks which operation of a and b drives y.
module select_op (
  input      [1:0] sel,
  input      [3:0] a,
  input      [3:0] b,
  output reg [3:0] y
);
  always @* begin
    // TODO: drive y with a & b, a | b, a ^ b or ~(a | b) according to sel.
    case (sel)
      default: y = 4'b0000;
    endcase
  end
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg  [1:0] sel;
  reg  [3:0] a, b;
  wire [3:0] y;
  integer    i;

  select_op dut (.sel(sel), .a(a), .b(b), .y(y));

  initial begin
    a = 4'b1100;
    b = 4'b1010;
    for (i = 0; i < 4; i = i + 1) begin
      sel = i[1:0];
      #1 $display("sel=%0d a=%b b=%b -> y=%b", sel, a, b, y);
    end
    a = 4'b0101;
    b = 4'b0101;
    for (i = 0; i < 4; i = i + 1) begin
      sel = i[1:0];
      #1 $display("sel=%0d a=%b b=%b -> y=%b", sel, a, b, y);
    end
    $finish;
  end
endmodule
