module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [1:0] sel = 0;
  reg  [3:0] a = 0, b = 0;
  wire [3:0] y;
  reg  [3:0] expected;
  integer    s, i, j, n;

  SelectOp dut (.clock(clock), .reset(reset), .io_sel(sel), .io_a(a), .io_b(b), .io_y(y));

  function [3:0] model(input [1:0] fs, input [3:0] fa, input [3:0] fb);
    case (fs)
      2'd0:    model = fa & fb;
      2'd1:    model = fa | fb;
      2'd2:    model = fa ^ fb;
      default: model = ~(fa | fb);
    endcase
  endfunction

  // Settle after an input change and compare. The clock never moves here, so
  // a mismatch that one clock edge repairs means y is registered.
  task check(input integer n);
    begin
      #1;
      expected = model(sel, a, b);
      if (y !== expected) begin
        clock = 1; #1; clock = 0; #1;
        if (y === expected)
          $display("case %0d: sel=%0d a=%b b=%b: y=%b appeared only after a clock edge; y must be combinational", n, sel, a, b, y);
        else
          $display("case %0d: sel=%0d a=%b b=%b: expected y=%b, got %b", n, sel, a, b, expected, y);
        $finish(1);
      end
    end
  endtask

  initial begin
    // Two reset edges so any register in the design starts from a defined value.
    #1 clock = 1; #1 clock = 0; #1 clock = 1; #1 clock = 0;
    #1 reset = 0;
    // Every (sel, a, b) combination, with the clock held low.
    n = 0;
    for (s = 0; s < 4; s = s + 1)
      for (i = 0; i < 16; i = i + 1)
        for (j = 0; j < 16; j = j + 1) begin
          sel = s; a = i; b = j; n = n + 1;
          check(n);
        end
    // Change one input at a time, still without a clock edge: y must follow at once.
    sel = 0; a = 4'b1100; b = 4'b1010; check(2000);
    a = 4'b0101; check(2001);
    b = 4'b0011; check(2002);
    sel = 1; check(2003);
    sel = 2; check(2004);
    sel = 3; check(2005);
    b = 4'b1111; check(2006);
    a = 4'b0000; check(2007);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
