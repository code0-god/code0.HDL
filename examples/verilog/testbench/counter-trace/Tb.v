module tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [3:0] count;

  counter dut (.clock(clock), .reset(reset), .count(count));

  // Period 10: rising edges at 5, 15, 25, ...
  always #5 clock = ~clock;

  // $display runs at the edge; $strobe waits until the edge's updates are done.
  always @(posedge clock) begin
    $display("EDGE t=%0t reset=%b count=%0d", $time, reset, count);
    $strobe("AFTER t=%0t count=%0d", $time, count);
  end

  initial begin
    repeat (2) @(posedge clock);
    // Change inputs on the falling edge, half a period away from sampling.
    @(negedge clock) reset = 0;
    repeat (4) @(posedge clock);
    #1 $finish;
  end
endmodule
