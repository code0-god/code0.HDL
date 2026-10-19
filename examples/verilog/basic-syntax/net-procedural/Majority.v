module majority (
  input  a,
  input  b,
  input  c,
  output y
);
  // y is a net, so a procedural block cannot assign it.
  always @* begin
    y = (a & b) | (a & c) | (b & c);
  end
endmodule
