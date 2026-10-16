// A 1-bit full adder built from two half adders.
module half_adder (
  input  a,
  input  b,
  output sum,
  output carry
);
  assign sum   = a ^ b;
  assign carry = a & b;
endmodule

module full_adder (
  input  a,
  input  b,
  input  cin,
  output sum,
  output cout
);
  wire s1, c1, c2;

  half_adder first  (.a(a),  .b(b),   .sum(s1),  .carry(c1));
  half_adder second (.a(a),  .b(cin), .sum(sum), .carry(c2));

  assign cout = c1 | c2;
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg  a = 0, b = 0, cin = 0;
  wire sum, cout;
  integer n;

  full_adder dut (.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));

  initial begin
    for (n = 0; n < 8; n = n + 1) begin
      {a, b, cin} = n;
      #1 $display("a=%b b=%b cin=%b -> cout=%b sum=%b", a, b, cin, cout, sum);
    end
    $finish;
  end
endmodule
