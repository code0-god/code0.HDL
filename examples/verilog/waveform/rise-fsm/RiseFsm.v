// A two-state rise detector built from its state table.
module rise_fsm (
  input      clock,
  input      reset,
  input      level,
  output     rise,
  output reg pulse,
  output reg state
);
  localparam LOW = 1'b0, HIGH = 1'b1;
  reg next;

  // Next-state logic: one branch per current state, every path assigned.
  always @* begin
    case (state)
      LOW:     next = level ? HIGH : LOW;
      HIGH:    next = level ? HIGH : LOW;
      default: next = LOW;
    endcase
  end

  // State register: the only block that writes state.
  always @(posedge clock) begin
    if (reset) state <= LOW;
    else       state <= next;
  end

  // Mealy output: reads the state and the input of this cycle.
  assign rise = (state == LOW) & level;

  // Registered copy of rise: one edge later, one full period wide.
  always @(posedge clock) begin
    if (reset) pulse <= 1'b0;
    else       pulse <= rise;
  end
endmodule
