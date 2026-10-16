module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        in = 0;
  wire       rise;
  wire [7:0] count;
  reg        prev;
  reg  [7:0] expected;
  reg  [15:0] lfsr;
  integer    i;

  EdgeCounter dut (.clock(clock), .reset(reset), .io_in(in), .io_rise(rise), .io_count(count));

  always #5 clock = ~clock;

  // Check the outputs for the current input, then let one rising edge pass.
  task cycle(input integer n);
    begin
      #1;
      if (rise !== (in & ~prev)) begin
        $display("case %0d: in=%0d after previous=%0d expected rise=%0d, got %b", n, in, prev, in & ~prev, rise);
        $finish(1);
      end
      if (count !== expected) begin
        $display("case %0d: expected count=%0d, got %0d", n, expected, count);
        $finish(1);
      end
      @(posedge clock);
      if (reset) begin
        prev = 0;
        expected = 0;
      end else begin
        if (in & ~prev) expected = expected + 1;
        prev = in;
      end
      #1;
    end
  endtask

  initial begin
    // Input already high while reset is held: reset defines the previous input as low.
    in = 1;
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    prev = 0;
    expected = 0;
    cycle(1);
    // A long high stretch counts once.
    for (i = 0; i < 5; i = i + 1) cycle(2);
    in = 0; cycle(3); cycle(3);
    in = 1; cycle(4);
    in = 0; cycle(5);
    // Alternating input: one edge every second cycle, enough to wrap the count.
    for (i = 0; i < 560; i = i + 1) begin
      in = i[0];
      cycle(6);
    end
    // Pseudo-random input.
    lfsr = 16'hace1;
    for (i = 0; i < 400; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      in = lfsr[0];
      cycle(7);
    end
    // Reset in the middle of a high stretch clears count and the remembered input.
    in = 1; cycle(8);
    reset = 1; cycle(9);
    reset = 0; cycle(10);
    cycle(11);
    in = 0; cycle(12);
    in = 1; cycle(13);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
