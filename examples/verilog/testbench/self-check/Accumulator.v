// An 8-bit accumulator: clear wins over add.
module accumulator (
  input            clock,
  input            clear,
  input            add,
  input      [7:0] in,
  output reg [7:0] acc
);
  always @(posedge clock) begin
    if (clear)    acc <= 8'd0;
    else if (add) acc <= acc + in;
  end
endmodule
