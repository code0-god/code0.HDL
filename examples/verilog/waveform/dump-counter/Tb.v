module tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [3:0] count;

  counter dut (.clock(clock), .reset(reset), .count(count));

  always #5 clock = ~clock;

  initial begin
    // Name the file first, then choose what to record: depth 0 means every level.
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    repeat (2) @(posedge clock);
    @(negedge clock) reset = 0;
    repeat (6) @(posedge clock);
    #1 $display("DONE t=%0t count=%0d", $time, count);
    $finish;
  end
endmodule
