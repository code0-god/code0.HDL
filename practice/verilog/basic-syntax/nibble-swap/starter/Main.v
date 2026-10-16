// Exchange the two 4-bit halves of a byte.
module nibble_swap (
  input  [7:0] value,
  output [7:0] swapped
);
  // TODO: put the high nibble of value in the low half and the low nibble in the high half.
  assign swapped = value;
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg  [7:0] value = 0;
  wire [7:0] swapped;

  nibble_swap dut (.value(value), .swapped(swapped));

  initial begin
    value = 8'hA5; #1 $display("value=%h swapped=%h", value, swapped);
    value = 8'h0F; #1 $display("value=%h swapped=%h", value, swapped);
    value = 8'h3C; #1 $display("value=%h swapped=%h", value, swapped);
    $finish;
  end
endmodule
