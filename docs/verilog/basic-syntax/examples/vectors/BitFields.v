module bit_fields (
  input  [7:0]  data,
  output [3:0]  high,
  output        lsb,
  output [10:0] framed,
  output [7:0]  repeated,
  output [3:0]  narrow,
  output [11:0] wide
);
  // A range selects bits; the result is as wide as the range.
  assign high     = data[7:4];
  assign lsb      = data[0];
  // Braces join pieces left to right, most significant first.
  assign framed   = {2'b10, data, 1'b0};
  assign repeated = {2{data[3:0]}};
  // A wider value loses its top bits; a narrower one is zero-extended.
  assign narrow   = data;
  assign wide     = data;
endmodule
