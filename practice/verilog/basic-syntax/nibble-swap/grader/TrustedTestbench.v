module practice_tb;
  reg  [7:0] value;
  wire [7:0] swapped;
  integer v;

  nibble_swap dut (.value(value), .swapped(swapped));

  initial begin
    for (v = 0; v < 256; v = v + 1) begin
      value = v; #1;
      if (swapped !== {value[3:0], value[7:4]}) begin
        $display("case %0d: value %h gave %h", v, value, swapped);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
