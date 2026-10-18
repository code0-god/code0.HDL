module practice_tb;
  reg         clock = 0;
  reg         reset = 1;
  reg         clear = 0;
  reg         enable = 0;
  wire [3:0]  q;
  reg  [3:0]  expected;
  reg  [15:0] lfsr;
  integer     i;

  ClearEnableCounter dut (.clock(clock), .reset(reset), .io_clear(clear), .io_enable(enable), .io_q(q));

  always #5 clock = ~clock;

  // One rising edge with the current inputs, then compare q with the reference register.
  task cycle(input integer n);
    begin
      @(posedge clock);
      if (reset) expected = 0;
      else if (clear) expected = 0;
      else if (enable) expected = expected + 1;
      #1;
      if (q !== expected) begin
        $display("case %0d: after an edge with reset=%0d clear=%0d enable=%0d expected q=%0d, got %0d", n, reset, clear, enable, expected, q);
        $finish(1);
      end
    end
  endtask

  initial begin
    // Reset held for two edges while enable is high: q stays 0.
    enable = 1;
    cycle(1); cycle(1);
    reset = 0;
    // clear and enable both high: clear wins.
    clear = 1; cycle(2);
    // Twenty enabled cycles cross 15 -> 0 and continue.
    clear = 0;
    for (i = 0; i < 20; i = i + 1) cycle(3);
    // enable low: q holds for five cycles.
    enable = 0;
    for (i = 0; i < 5; i = i + 1) cycle(4);
    // Count a little, then clear in the middle of a count.
    enable = 1; cycle(5); cycle(5); cycle(5);
    clear = 1; enable = 0; cycle(6);
    // Repeated clears keep zero, with and without enable.
    enable = 1; cycle(7); cycle(7);
    clear = 0; enable = 0; cycle(8);
    // Restart from zero.
    enable = 1;
    for (i = 0; i < 7; i = i + 1) cycle(9);
    // Pseudo-random clear/enable sequence against the reference register.
    lfsr = 16'hace1;
    for (i = 0; i < 200; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      clear  = lfsr[3] & lfsr[7];
      enable = lfsr[0];
      cycle(10);
    end
    // Reset in the middle of a count clears q as well.
    clear = 0; enable = 1; cycle(11); cycle(11);
    reset = 1; cycle(12);
    reset = 0; cycle(13); cycle(13);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
