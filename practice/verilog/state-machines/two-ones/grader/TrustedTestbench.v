module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        din = 0;
  wire       seen;
  integer    run_model = 0;
  reg        known = 0;
  reg [15:0] lfsr = 16'h9E37;
  reg [23:0] pattern = 24'b0110_1110_1011_1111_0010_0110;
  integer    i;
  integer    cycles = 0;
  integer    idx;

  two_ones dut (.clock(clock), .reset(reset), .din(din), .seen(seen));

  task expect_seen(input [79:0] when_);
    begin
      if (known && seen !== (run_model >= 2)) begin
        $display("cycle %0d (%0s): din=%b, ones in a row so far=%0d: expected seen=%b, got %b",
                 idx, when_, din, run_model, run_model >= 2, seen);
        $finish(1);
      end
    end
  endtask

  // seen must follow the state alone: it is checked after the input changes
  // inside a cycle and again just after the edge.
  task cycle(input r, input d);
    begin
      idx = cycles;
      reset = r; din = d;
      #2 expect_seen("before edge");
      #3 clock = 1;
      if (r) begin run_model = 0; known = 1; cycles = -1; end
      else if (d) run_model = (run_model >= 2) ? 2 : run_model + 1;
      else run_model = 0;
      cycles = cycles + 1;
      #1 expect_seen("after edge");
      #4 clock = 0;
    end
  endtask

  initial begin
    cycle(1, 0); cycle(1, 1);
    for (i = 23; i >= 0; i = i - 1) cycle(0, pattern[i]);
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      cycle(0, lfsr[0]);
    end
    // A long run of ones keeps seen high; one zero drops it.
    for (i = 0; i < 6; i = i + 1) cycle(0, 1);
    cycle(0, 0); cycle(0, 1); cycle(0, 1);
    // Reset in the middle of a run starts counting again.
    cycle(1, 1); cycle(0, 1); cycle(0, 1); cycle(0, 1);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
