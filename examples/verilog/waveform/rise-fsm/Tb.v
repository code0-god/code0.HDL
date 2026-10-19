module tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        level = 0;
  wire       rise, pulse, state;
  reg  [9:0] pattern = 10'b01110_10011;
  integer    i;
  integer    rises = 0;

  rise_fsm dut (.clock(clock), .reset(reset), .level(level), .rise(rise), .pulse(pulse), .state(state));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    // Reset across two rising edges, released on a falling edge.
    @(negedge clock);
    @(negedge clock) reset = 0;
    for (i = 0; i < 10; i = i + 1) begin
      // Inputs change on the falling edge; one time unit later the line shows
      // the state before the next rising edge and the outputs of this cycle.
      level = pattern[9 - i];
      #1 $display("cycle %0d: level=%b state=%s rise=%b pulse=%b",
                  i, level, state ? "HIGH" : "LOW ", rise, pulse);
      rises = rises + rise;
      @(negedge clock);
    end
    $display("DONE rises=%0d", rises);
    $finish;
  end
endmodule
