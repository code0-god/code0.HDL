module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [3:0] digit = 0;
  wire [7:0] ascii;
  reg  [7:0] expected;
  integer    i;
  integer    round;

  HexChar dut (.clock(clock), .reset(reset), .io_digit(digit), .io_ascii(ascii));

  always #5 clock = ~clock;

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    // Every digit, in order and then in reverse, across clock edges.
    for (round = 0; round < 2; round = round + 1) begin
      for (i = 0; i < 16; i = i + 1) begin
        digit = round == 0 ? i : 15 - i;
        #1;
        expected = digit < 10 ? 8'd48 + digit : 8'd87 + digit;
        if (ascii !== expected) begin
          $display("case %0d: digit=%0d expected code %0d, got %0d", round + 1, digit, expected, ascii);
          $finish(1);
        end
        @(posedge clock); #1;
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
