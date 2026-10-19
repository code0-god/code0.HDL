module ExternalRegister (
  input  wire       CLK,
  input  wire       RST_N,
  input  wire [7:0] D_IN,
  input  wire       EN,
  output reg  [7:0] Q_OUT
);
  always @(posedge CLK) begin
    if (!RST_N)
      Q_OUT <= 8'h00;
    else if (EN)
      Q_OUT <= D_IN;
  end
endmodule
