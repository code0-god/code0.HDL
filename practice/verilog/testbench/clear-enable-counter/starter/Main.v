// A 4-bit counter: clear returns it to 0, enable advances it, otherwise it holds.
module clear_enable_counter (
  input            clock,
  input            clear,
  input            enable,
  output reg [3:0] q
);
  always @(posedge clock) begin
    // TODO: decide q's next value from clear and enable, in that priority.
    q <= q;
  end
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        clear = 1;
  reg        enable = 0;
  wire [3:0] q;
  integer    cycle = 0;

  clear_enable_counter dut (.clock(clock), .clear(clear), .enable(enable), .q(q));

  always #5 clock = ~clock;

  // Inputs change on the falling edge, so the rising edge samples settled values.
  always @(negedge clock) begin
    case (cycle)
      2:  begin clear = 0; enable = 1; end
      6:  enable = 0;
      8:  enable = 1;
      10: clear = 1;
      11: clear = 0;
    endcase
  end

  // Printed after the rising edge: q already holds the value that edge produced.
  always @(posedge clock) begin
    #1 $display("cycle %0d: clear=%0d enable=%0d q=%0d", cycle, clear, enable, q);
    cycle = cycle + 1;
    if (cycle == 14) $finish;
  end
endmodule
