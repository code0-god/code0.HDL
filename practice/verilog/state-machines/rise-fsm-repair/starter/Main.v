// Two-state rise detector: rise is 1 in a cycle whose level is 1 while the
// level sampled at the previous rising edge was 0.
module rise_fsm (
  input  clock,
  input  reset,
  input  level,
  output rise
);
  localparam LOW = 1'b0, HIGH = 1'b1;
  reg state, next;

  always @* begin
    case (state)
      LOW:     next = level ? HIGH : LOW;
      HIGH:    next = level ? HIGH : HIGH;
      default: next = LOW;
    endcase
  end

  always @(posedge clock) begin
    if (reset) state <= LOW;
    else       state <= next;
  end

  assign rise = (state == LOW) & level;
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        level = 0;
  wire       rise;
  reg [11:0] pattern = 12'b0110_1110_0101;
  integer    i;
  integer    rises = 0;

  rise_fsm dut (.clock(clock), .reset(reset), .level(level), .rise(rise));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    @(negedge clock);
    @(negedge clock) reset = 0;
    // Each line: the level applied in one cycle and the rise seen before its rising edge.
    for (i = 0; i < 12; i = i + 1) begin
      level = pattern[11 - i];
      #1 $display("cycle %0d: level=%b rise=%b", i, level, rise);
      rises = rises + rise;
      @(negedge clock);
    end
    $display("rises=%0d", rises);
    $finish;
  end
endmodule
