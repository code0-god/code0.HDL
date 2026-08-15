module ExternalAdder (
  input  wire [7:0] A,
  input  wire [7:0] B,
  output wire [7:0] SUM
);
  assign SUM = A + B;
endmodule
