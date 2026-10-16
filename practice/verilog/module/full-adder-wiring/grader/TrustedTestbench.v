module practice_tb;
  reg  a, b, cin;
  wire sum, cout;
  integer n;

  full_adder dut (.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));

  initial begin
    for (n = 0; n < 8; n = n + 1) begin
      {a, b, cin} = n; #1;
      if ({cout, sum} !== a + b + cin) begin
        $display("case %0d: a=%b b=%b cin=%b expected %0d, got cout=%b sum=%b",
                 n, a, b, cin, a + b + cin, cout, sum);
        $finish(1);
      end
    end
    for (n = 7; n >= 0; n = n - 1) begin
      {a, b, cin} = n; #1;
      if ({cout, sum} !== a + b + cin) begin
        $display("case %0d: a=%b b=%b cin=%b expected %0d, got cout=%b sum=%b",
                 8 + n, a, b, cin, a + b + cin, cout, sum);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
