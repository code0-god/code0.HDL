module tb;
  reg  a, b;
  wire sum, carry;
  integer i;

  // Named connections: .port(signal), so order in the list does not matter.
  half_adder dut (.a(a), .b(b), .carry(carry), .sum(sum));

  initial begin
    for (i = 0; i < 4; i = i + 1) begin
      // Unpack the loop count into the two input bits.
      {a, b} = i;
      #1 $display("HA a=%b b=%b -> carry=%b sum=%b", a, b, carry, sum);
    end
    $finish;
  end
endmodule
