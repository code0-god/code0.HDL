module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        valid = 0;
  reg        start = 0;
  reg  [7:0] data = 0;
  wire [7:0] sum;
  reg  [7:0] expSum;
  integer    i;

  FrameSum dut (.clock(clock), .reset(reset), .io_valid(valid), .io_start(start), .io_data(data), .io_sum(sum));

  always #5 clock = ~clock;

  task cycle(input integer n);
    begin
      #1;
      if (sum !== expSum) begin
        $display("case %0d: expected sum=%0d, got %0d", n, expSum, sum);
        $finish(1);
      end
      @(posedge clock);
      if (reset) expSum = 0;
      else if (valid && start) expSum = data;
      else if (valid) expSum = expSum + data;
      #1;
    end
  endtask

  task drive(input v, input s, input [7:0] d, input integer n);
    begin
      valid = v; start = s; data = d;
      cycle(n);
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    expSum = 0;
    cycle(1);
    // A frame that starts from a non-zero sum.
    drive(1, 0, 8'd7, 2); drive(1, 0, 8'd9, 2);
    drive(1, 1, 8'd40, 3); drive(1, 0, 8'd2, 3); drive(0, 0, 8'd99, 3);
    // Back-to-back frames: each start byte replaces the sum.
    drive(1, 1, 8'd200, 4); drive(1, 0, 8'd100, 4); drive(1, 1, 8'd1, 4); drive(1, 1, 8'd3, 4);
    // start without valid changes nothing, even with data present.
    drive(0, 1, 8'd55, 5); drive(0, 1, 8'd0, 5); drive(1, 0, 8'd4, 5);
    // A start byte of zero still begins a frame.
    drive(1, 0, 8'd77, 6); drive(1, 1, 8'd0, 6); drive(0, 0, 8'd0, 6);
    // Long frame that wraps modulo 256.
    drive(1, 1, 8'd250, 7);
    for (i = 0; i < 20; i = i + 1) drive(1, 0, i * 13, 7);
    drive(0, 0, 8'd0, 7);
    // Reset in the middle of a frame, also while a start byte is presented.
    drive(1, 1, 8'd33, 8);
    reset = 1; drive(1, 1, 8'd44, 8);
    reset = 0; drive(1, 0, 8'd5, 9); drive(0, 0, 8'd0, 9);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
