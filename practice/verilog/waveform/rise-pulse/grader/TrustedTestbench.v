module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        level = 0;
  wire       pulse;
  reg        prev_model, pulse_model;
  reg        known = 0;
  reg [15:0] lfsr = 16'hACE1;
  reg [31:0] pattern = 32'b0111_0100_1100_0101_1111_0000_1010_0110;
  integer    i;
  integer    checks = 0;

  rise_pulse dut (.clock(clock), .reset(reset), .level(level), .pulse(pulse));

  task check;
    begin
      checks = checks + 1;
      if (known && pulse !== pulse_model) begin
        $display("case %0d: reset=%b level=%b expected pulse %b, got %b",
                 checks, reset, level, pulse_model, pulse);
        $finish(1);
      end
    end
  endtask

  // One clock period: inputs change while clock is low, the edge comes 5 units later.
  task cycle(input r, input l);
    begin
      reset = r; level = l;
      #2 check;
      #3 clock = 1;
      if (r) begin
        prev_model = 0; pulse_model = 0; known = 1;
      end else begin
        pulse_model = l & ~prev_model; prev_model = l;
      end
      #1 check;
      #4 clock = 0;
    end
  endtask

  initial begin
    cycle(1, 0); cycle(1, 0);
    for (i = 31; i >= 0; i = i - 1) cycle(0, pattern[i]);
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      cycle(0, lfsr[0]);
    end
    // A long high level gives one pulse, not one per cycle.
    for (i = 0; i < 6; i = i + 1) cycle(0, 1);
    cycle(0, 0);
    for (i = 0; i < 6; i = i + 1) cycle(0, 1);
    // Reset clears the remembered level, so a level held high through reset rises again.
    cycle(1, 1); cycle(1, 1);
    cycle(0, 1); cycle(0, 1); cycle(0, 0);
    // A rise while reset is high produces no pulse.
    cycle(1, 0); cycle(1, 1); cycle(0, 1); cycle(0, 0); cycle(0, 1);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
