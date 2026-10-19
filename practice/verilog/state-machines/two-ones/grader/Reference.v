// Raise seen while the last two values of din sampled at rising edges were both 1.
// seen is a Moore output: it depends on the state only.
module two_ones (
  input      clock,
  input      reset,
  input      din,
  output     seen
);
  localparam ZERO = 2'd0, ONE = 2'd1, TWO = 2'd2;
  reg [1:0] state, next;

  always @* begin
    case (state)
      ZERO:    next = din ? ONE : ZERO;
      ONE:     next = din ? TWO : ZERO;
      TWO:     next = din ? TWO : ZERO;
      default: next = ZERO;
    endcase
  end

  always @(posedge clock) begin
    if (reset) state <= ZERO;
    else       state <= next;
  end

  assign seen = (state == TWO);
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        din = 0;
  wire       seen;
  reg [11:0] pattern = 12'b0110_1110_1011;
  integer    i;

  two_ones dut (.clock(clock), .reset(reset), .din(din), .seen(seen));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    @(negedge clock);
    @(negedge clock) reset = 0;
    // Each line: din applied in one cycle, sampled by the rising edge that ends it,
    // and seen just after that edge.
    for (i = 0; i < 12; i = i + 1) begin
      din = pattern[11 - i];
      @(posedge clock) #1 $display("cycle %0d: din=%b seen=%b", i, din, seen);
      @(negedge clock);
    end
    $finish;
  end
endmodule
