// One 4-to-1 multiplexer, written three legal ways.
module mux4_assign (
  input  [1:0] sel,
  input        a, b, c, d,
  output       y
);
  assign y = (sel == 2'd0) ? a :
             (sel == 2'd1) ? b :
             (sel == 2'd2) ? c : d;
endmodule

module mux4_if (
  input      [1:0] sel,
  input            a, b, c, d,
  output reg       y
);
  // reg here is a variable, not a flip-flop: there is no clock.
  always @* begin
    if      (sel == 2'd0) y = a;
    else if (sel == 2'd1) y = b;
    else if (sel == 2'd2) y = c;
    else                  y = d;
  end
endmodule

module mux4_case (
  input      [1:0] sel,
  input            a, b, c, d,
  output reg       y
);
  always @* begin
    case (sel)
      2'd0:    y = a;
      2'd1:    y = b;
      2'd2:    y = c;
      default: y = d;
    endcase
  end
endmodule
