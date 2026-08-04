module tb;
  reg  a = 0, b = 0;
  wire sum, carry;

  // Instantiate the design under test.
  // Named port connection (.port(net)) is preferred over positional.
  half_adder dut (
    .a(a), .b(b),
    .sum(sum), .carry(carry)
  );

  initial begin
    // 0+0
    #1; $display("0+0: sum=%0b carry=%0b", sum, carry);
    // 0+1
    b = 1;
    #1; $display("0+1: sum=%0b carry=%0b", sum, carry);
    // 1+1
    a = 1;
    #1; $display("1+1: sum=%0b carry=%0b", sum, carry);
    $finish;
  end
endmodule
