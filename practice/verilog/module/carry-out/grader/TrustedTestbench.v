module practice_tb;
  reg  [3:0] a, b;
  wire [4:0] sum;
  integer x, y;

  adder4 dut (.a(a), .b(b), .sum(sum));

  initial begin
    for (x = 0; x < 16; x = x + 1) begin
      for (y = 0; y < 16; y = y + 1) begin
        a = x; b = y; #1;
        if (sum !== x + y) begin
          $display("case %0d + %0d: expected %0d, got %0d", x, y, x + y, sum);
          $finish(1);
        end
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
