module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        load = 0;
  reg  [7:0] cycles = 0;
  wire [7:0] left;
  wire       done;
  reg  [7:0] expLeft;
  integer    i;

  Countdown dut (.clock(clock), .reset(reset), .io_load(load), .io_cycles(cycles), .io_left(left), .io_done(done));

  always #5 clock = ~clock;

  task cycle(input integer n);
    begin
      #1;
      if (left !== expLeft) begin
        $display("case %0d: expected left=%0d, got %0d", n, expLeft, left);
        $finish(1);
      end
      if (done !== (expLeft == 0)) begin
        $display("case %0d: expected done=%0d with left=%0d, got %b", n, expLeft == 0, expLeft, done);
        $finish(1);
      end
      @(posedge clock);
      if (reset) expLeft = 0;
      else if (load) expLeft = cycles;
      else if (expLeft != 0) expLeft = expLeft - 1;
      #1;
    end
  endtask

  task run(input [7:0] n, input integer idle, input integer c);
    begin
      cycles = n; load = 1; cycle(c);
      load = 0; cycles = 8'hff;
      for (i = 0; i < idle; i = i + 1) cycle(c);
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    expLeft = 0;
    cycle(1); cycle(1);
    // Short counts, including 0 and 1, each run past zero.
    run(8'd1, 4, 2);
    run(8'd0, 3, 3);
    run(8'd2, 5, 4);
    run(8'd5, 8, 5);
    // A long count.
    run(8'd40, 44, 6);
    // Reload while counting, and load held high for several cycles.
    run(8'd9, 3, 7);
    run(8'd3, 6, 7);
    cycles = 8'd6; load = 1; cycle(8); cycle(8); cycle(8);
    load = 0;
    for (i = 0; i < 9; i = i + 1) cycle(8);
    // Reset in the middle of a count, and reset while loading.
    run(8'd12, 4, 9);
    reset = 1; cycle(10);
    reset = 0; cycle(10); cycle(10);
    cycles = 8'd7; load = 1; reset = 1; cycle(11);
    load = 0; reset = 0; cycle(11); cycle(11);
    run(8'd255, 260, 12);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
