module literals;
  reg [7:0] value;
  reg [3:0] nibble;
  reg [7:0] never_set;

  initial begin
    value = 8'hA5;
    // One stored pattern, printed in three radixes.
    $display("RADIX hex=%h bin=%b dec=%0d", value, value, value);
    // %d pads to the widest decimal an 8-bit value can need.
    $display("PAD [%d] [%0d]", 8'd7, 8'd7);
    nibble = 4'b10x1;
    $display("FOUR-STATE nibble=%b", nibble);
    // A variable nobody has assigned yet holds x in every bit.
    $display("UNSET never_set=%b", never_set);
    // Any unknown input bit makes the whole sum unknown.
    $display("X-ADD %b", nibble + 4'd1);
    $display("SIZES %0d %0d", $bits(8'hA5), $bits('hA5));
    $finish;
  end
endmodule
