module practice_tb;
  reg        clock = 0;
  reg        clear = 1;
  reg        enable = 1;
  wire [3:0] q;
  reg  [3:0] model;
  reg  [15:0] lfsr;
  integer    i;
  integer    checks = 0;

  clear_enable_counter dut (.clock(clock), .clear(clear), .enable(enable), .q(q));

  // One rising edge, then the model takes the same step and q is compared
  // one time unit after the edge, once the register has settled.
  task tick;
    begin
      #5 clock = 1;
      model = clear ? 4'd0 : enable ? model + 4'd1 : model;
      #1;
      checks = checks + 1;
      if (q !== model) begin
        $display("case %0d: clear=%0d enable=%0d expected q=%0d, got %0d", checks, clear, enable, model, q);
        $finish(1);
      end
      #4 clock = 0;
    end
  endtask

  initial begin
    // Initialisation: clear held for two edges, with enable high, defines q = 0.
    model = 4'd0;
    tick; tick;
    // clear and enable both high stays at 0; clear alone stays at 0.
    clear = 1; enable = 1; tick; tick;
    clear = 1; enable = 0; tick;
    // Count through the wrap at 15 -> 0 and on.
    clear = 0; enable = 1;
    for (i = 0; i < 20; i = i + 1) tick;
    // Hold.
    enable = 0;
    for (i = 0; i < 5; i = i + 1) tick;
    // Resume, clear in the middle of counting, resume again.
    enable = 1; tick; tick; tick;
    clear = 1; tick;
    clear = 0; tick; tick;
    // Repeated clears with enable low and high.
    enable = 0; clear = 1; tick; clear = 0; tick; clear = 1; tick; clear = 0; tick;
    enable = 1; clear = 1; tick; tick; clear = 0; tick;
    // Pseudo-random clear and enable, compared against the model every edge.
    lfsr = 16'h5a3c;
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      clear = lfsr[0] & lfsr[1] & lfsr[2];
      enable = lfsr[3] | lfsr[4];
      tick;
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
