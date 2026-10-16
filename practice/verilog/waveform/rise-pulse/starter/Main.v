// Raise pulse for exactly one clock cycle each time level goes from 0 to 1.
module rise_pulse (
  input      clock,
  input      reset,
  input      level,
  output reg pulse
);
  reg prev;

  always @(posedge clock) begin
    if (reset) begin
      prev  <= 1'b0;
      pulse <= 1'b0;
    end else begin
      prev  <= level;
      // TODO: drive pulse high only on the first cycle after level rises.
      pulse <= level;
    end
  end
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        level = 0;
  wire       pulse;
  reg [11:0] pattern = 12'b0111_0100_1100;
  integer    i;

  rise_pulse dut (.clock(clock), .reset(reset), .level(level), .pulse(pulse));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    // Hold reset across two rising edges, then release it on a falling edge.
    @(negedge clock);
    @(negedge clock) reset = 0;
    // Each line: the level sampled at one rising edge and the pulse that edge produced.
    for (i = 0; i < 12; i = i + 1) begin
      level = pattern[11 - i];
      @(negedge clock);
      $display("cycle %0d: level=%b pulse=%b", i, level, pulse);
    end
    $finish;
  end
endmodule
