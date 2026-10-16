module full_adder (
  input  a,
  input  b,
  input  cin,
  output sum,
  output cout
);
  assign sum  = a ^ b ^ cin;
  assign cout = (a & b) | (cin & (a ^ b));
endmodule

module carry_chain (
  input  a,
  input  b,
  input  c,
  output s,
  output co
);
  // The port is named cin, not cn.
  full_adder u0 (.a(a), .b(b), .cn(c), .sum(s), .cout(co));
endmodule
