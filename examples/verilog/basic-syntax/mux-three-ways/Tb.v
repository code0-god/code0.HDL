module tb;
  reg  [1:0] sel;
  reg        a, b, c, d;
  wire       y_assign, y_if, y_case;
  integer    i, mismatches = 0;

  mux4_assign u_assign (.sel(sel), .a(a), .b(b), .c(c), .d(d), .y(y_assign));
  mux4_if     u_if     (.sel(sel), .a(a), .b(b), .c(c), .d(d), .y(y_if));
  mux4_case   u_case   (.sel(sel), .a(a), .b(b), .c(c), .d(d), .y(y_case));

  initial begin
    // One data pattern, every select value: a=0 b=1 c=1 d=0.
    {a, b, c, d} = 4'b0110;
    for (i = 0; i < 4; i = i + 1) begin
      sel = i;
      #1 $display("SEL %0d assign=%b if=%b case=%b", sel, y_assign, y_if, y_case);
    end
    // Every combination of sel and data: 4 x 16 = 64.
    for (i = 0; i < 64; i = i + 1) begin
      {sel, a, b, c, d} = i;
      #1;
      if (y_if !== y_assign || y_case !== y_assign) mismatches = mismatches + 1;
    end
    $display("COMPARED 64 combinations mismatches=%0d", mismatches);
    $finish;
  end
endmodule
