// A counter that steps 0, 1, ..., 9 and then wraps back to 0.
module decade_counter (
  input            clock,
  input            reset,
  output reg [3:0] count
);
  always @(posedge clock) begin
    if (reset) count <= 0;
    // TODO: return to 0 after 9 instead of continuing to 10.
    else       count <= count + 1;
  end
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [3:0] count;
  integer    cycle = 0;

  decade_counter dut (.clock(clock), .reset(reset), .count(count));

  always #5 clock = ~clock;

  initial #12 reset = 0;

  always @(posedge clock) begin
    if (!reset) begin
      $display("cycle %0d: count = %0d", cycle, count);
      cycle = cycle + 1;
      if (cycle == 13) $finish;
    end
  end
endmodule
