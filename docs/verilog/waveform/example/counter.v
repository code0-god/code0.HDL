module counter (
  input             clock,
  input             reset,
  output reg [7:0]  count
);
  always @(posedge clock) begin
    if (reset) count <= 0;
    else       count <= count + 1;
  end
endmodule
