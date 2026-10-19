module ExternalLimiter #(
  parameter integer LIMIT = 255
) (
  input  wire [7:0] IN,
  output wire [7:0] OUT
);
  assign OUT = (IN > LIMIT) ? LIMIT[7:0] : IN;
endmodule
