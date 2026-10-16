// A 4-bit adder whose 5-bit sum must keep the carry.
module adder4 (
  input  [3:0] a,
  input  [3:0] b,
  output [4:0] sum
);
  // TODO: produce all five bits of the sum.
  assign sum = {1'b0, a + b};
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg  [3:0] a = 0, b = 0;
  wire [4:0] sum;

  adder4 dut (.a(a), .b(b), .sum(sum));

  initial begin
    a = 4'd3;  b = 4'd4;  #1 $display("3 + 4 = %0d", sum);
    a = 4'd9;  b = 4'd8;  #1 $display("9 + 8 = %0d", sum);
    a = 4'd15; b = 4'd15; #1 $display("15 + 15 = %0d", sum);
    $finish;
  end
endmodule
