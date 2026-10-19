module tb;
  reg  clock = 0;
  reg  reset = 1;
  wire led;

  blinker dut (.clock(clock), .reset(reset), .led(led));

  always #5 clock = ~clock;

  always @(led) $display("LED t=%0t led=%b", $time, led);

  initial begin
    $dumpfile("dump.vcd");
    // Depth 1: only the signals declared directly in tb.
    $dumpvars(1, tb);
    // A second call adds one more scope, here the divider two levels down.
    $dumpvars(1, tb.dut.div);
    @(negedge clock) reset = 0;
    repeat (12) @(posedge clock);
    #1 $finish;
  end
endmodule
