// A 4-bit event counter with an enable and a synchronous, active-high reset.
module event_counter (
  input            clock,
  input            reset,
  input            enable,
  output reg [3:0] count
);
  always @(posedge clock) begin
    if (enable) begin
      if (reset) count <= 0;
      else       count <= count + 1;
    end
  end
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        enable = 1;
  wire [3:0] count;
  integer    cycle = 0;

  event_counter dut (.clock(clock), .reset(reset), .enable(enable), .count(count));

  always #5 clock = ~clock;

  // Stimulus changes on falling edges, away from the rising edge that samples it.
  always @(negedge clock) begin
    case (cycle)
      2:  reset  <= 0;
      6:  enable <= 0;
      8:  reset  <= 1;
      9:  reset  <= 0;
      10: enable <= 1;
    endcase
  end

  always @(posedge clock) begin
    $display("cycle %0d: reset=%b enable=%b count=%0d", cycle, reset, enable, count);
    cycle = cycle + 1;
    if (cycle == 14) $finish;
  end
endmodule
