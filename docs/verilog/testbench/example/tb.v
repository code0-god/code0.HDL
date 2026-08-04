module tb;
  reg        clock = 0;
  reg        reset = 1;   // start in reset
  wire [7:0] count;

  // Instantiate the DUT
  counter dut (
    .clock(clock),
    .reset(reset),
    .count(count)
  );

  // Free-running 10-time-unit clock (5 high, 5 low)
  always #5 clock = ~clock;

  // Release reset after 1.2 clock periods
  initial #12 reset = 0;

  // Check: print count on every rising edge, stop at 5
  always @(posedge clock) begin
    if (!reset) begin
      $display("count = %0d", count);
      if (count == 5) $finish;
    end
  end
endmodule
