`timescale 1ns / 1ps

// The same AND function, once as a wire and once as a register.
module and_paths (
  input      clock,
  input      a,
  input      b,
  output     y_comb,
  output reg y_reg
);
  assign y_comb = a & b;
  always @(posedge clock) y_reg <= a & b;
endmodule
