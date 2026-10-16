module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [2:0] code;
  wire [4:0] beats;
  integer    c;
  reg  [4:0] exp;

  BurstBeats dut (.clock(clock), .reset(reset), .io_code(code), .io_beats(beats));

  initial begin
    #1 reset = 0;
    for (c = 7; c >= 0; c = c - 1) begin
      code = c; #1;
      exp = (c <= 4) ? (5'd1 << c) : 5'd0;
      if (beats !== exp) begin
        $display("case code %0d: expected %0d beats, got %0d", c, exp, beats);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
