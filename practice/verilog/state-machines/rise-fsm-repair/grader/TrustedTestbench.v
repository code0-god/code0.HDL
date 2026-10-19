module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        level = 0;
  wire       rise;
  reg        prev_model = 0;
  reg        known = 0;
  reg [15:0] lfsr = 16'hB5C3;
  reg [23:0] pattern = 24'b0110_1110_0101_1100_0011_1010;
  integer    i;
  integer    cycles = 0;

  rise_fsm dut (.clock(clock), .reset(reset), .level(level), .rise(rise));

  // The Mealy output is checked inside the cycle, after the input settles and before the edge.
  task cycle(input r, input l);
    begin
      reset = r; level = l;
      #2;
      if (known && !r && rise !== (l & ~prev_model)) begin
        $display("cycle %0d: level=%b, previous sampled level=%b: expected rise=%b, got %b",
                 cycles, l, prev_model, l & ~prev_model, rise);
        $finish(1);
      end
      #3 clock = 1;
      if (r) begin prev_model = 0; known = 1; cycles = -1; end
      else prev_model = l;
      cycles = cycles + 1;
      #5 clock = 0;
    end
  endtask

  initial begin
    cycle(1, 0); cycle(1, 0);
    for (i = 23; i >= 0; i = i - 1) cycle(0, pattern[i]);
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      cycle(0, lfsr[0]);
    end
    // A long high level rises once; after a fall it must rise again.
    for (i = 0; i < 5; i = i + 1) cycle(0, 1);
    cycle(0, 0);
    for (i = 0; i < 3; i = i + 1) cycle(0, 1);
    // Reset returns the machine to LOW, so a level held high through reset rises again.
    cycle(1, 1); cycle(0, 1); cycle(0, 1); cycle(0, 0); cycle(0, 1);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
