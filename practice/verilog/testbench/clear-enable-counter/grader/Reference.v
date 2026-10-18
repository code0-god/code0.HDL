// A 4-bit counter: clear returns it to 0, enable advances it, otherwise it holds.
module clear_enable_counter (
  input            clock,
  input            clear,
  input            enable,
  output reg [3:0] q
);
  always @(posedge clock) begin
    if (clear)       q <= 4'd0;
    else if (enable) q <= q + 4'd1;
    else             q <= q;
  end
endmodule
