// tick is high for one cycle in every four.
module divider (
  input  clock,
  input  reset,
  output tick
);
  reg [1:0] phase;
  always @(posedge clock) begin
    if (reset) phase <= 2'd0;
    else       phase <= phase + 2'd1;
  end
  assign tick = (phase == 2'd3);
endmodule

// The LED toggles on every tick from the divider.
module blinker (
  input      clock,
  input      reset,
  output reg led
);
  wire tick;
  divider div (.clock(clock), .reset(reset), .tick(tick));
  always @(posedge clock) begin
    if (reset)     led <= 1'b0;
    else if (tick) led <= ~led;
  end
endmodule
