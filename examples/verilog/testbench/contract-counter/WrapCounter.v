// Counts 0 to 5 and wraps. Priority: reset, then enable, then hold.
module wrap_counter (
  input            clock,
  input            reset,
  input            enable,
  output reg [2:0] count
);
  always @(posedge clock) begin
    if (reset)
      count <= 3'd0;
    else if (enable) begin
      if (count == 3'd5) count <= 3'd0;
      else               count <= count + 3'd1;
    end
    // No final else: with enable low the register holds.
  end
endmodule
