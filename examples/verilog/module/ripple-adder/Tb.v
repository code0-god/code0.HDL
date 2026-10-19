module tb;
  reg  [3:0] a, b;
  reg        cin;
  wire [3:0] sum;
  wire       cout;
  integer x, y, errors;

  ripple4 dut (.a(a), .b(b), .cin(cin), .sum(sum), .cout(cout));

  initial begin
    a = 4'd9; b = 4'd5; cin = 1'b0;
    #1 $display("RIPPLE 9+5+0 -> cout=%b sum=%0d", cout, sum);
    a = 4'd15; b = 4'd0; cin = 1'b1;
    #1 $display("RIPPLE 15+0+1 -> cout=%b sum=%0d", cout, sum);
    // Compare all 512 input combinations with the + operator.
    errors = 0;
    for (x = 0; x < 32; x = x + 1)
      for (y = 0; y < 16; y = y + 1) begin
        {cin, a} = x; b = y; #1;
        if ({cout, sum} !== a + b + cin) errors = errors + 1;
      end
    $display("EXHAUSTIVE errors=%0d", errors);
    $finish;
  end
endmodule
