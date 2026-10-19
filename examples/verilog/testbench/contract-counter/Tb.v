module tb;
  reg        clock = 0;
  reg        reset = 1, enable = 0;
  reg  [2:0] prev;
  wire [2:0] count;

  wrap_counter dut (.clock(clock), .reset(reset), .enable(enable), .count(count));

  always #5 clock = ~clock;

  // One line per rising edge: the value read at the edge, then the value after it.
  always @(posedge clock) begin
    prev = count;
    $strobe("EDGE t=%0t reset=%b enable=%b prev=%0d count=%0d", $time, reset, enable, prev, count);
  end

  // Drive both inputs on the falling edge, half a period before they are sampled.
  task apply(input r, input e);
    begin
      @(negedge clock);
      reset = r; enable = e;
    end
  endtask

  initial begin
    // Count twice, hold once, then count up to 5.
    apply(0, 1); apply(0, 1);
    apply(0, 0);
    apply(0, 1); apply(0, 1); apply(0, 1);
    // Wrap to 0 and count once more, then reset while enabled and reset again.
    apply(0, 1); apply(0, 1);
    apply(1, 1);
    apply(1, 0);
    apply(0, 1);
    @(posedge clock) #1 $finish;
  end
endmodule
