module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] x0, x1, x2, x3, y0, y1, y2, y3;
  wire [7:0] d0, d1, d2, d3;
  integer n, seed, r, s;

  LaneDistance dut (
    .clock(clock), .reset(reset),
    .io_x_0(x0), .io_x_1(x1), .io_x_2(x2), .io_x_3(x3),
    .io_y_0(y0), .io_y_1(y1), .io_y_2(y2), .io_y_3(y3),
    .io_d_0(d0), .io_d_1(d1), .io_d_2(d2), .io_d_3(d3)
  );

  function [7:0] absdiff;
    input [7:0] p;
    input [7:0] q;
    begin
      absdiff = (p > q) ? p - q : q - p;
    end
  endfunction

  initial begin
    #1 reset = 0;
    seed = 5;
    for (n = 0; n < 400; n = n + 1) begin
      r = $random(seed); s = $random(seed);
      if (n == 0) begin r = 0; s = 32'hffffffff; end
      if (n == 1) begin r = 32'hff00ff00; s = 32'h00ff00ff; end
      x0 = r[7:0]; x1 = r[15:8]; x2 = r[23:16]; x3 = r[31:24];
      y0 = s[7:0]; y1 = s[15:8]; y2 = s[23:16]; y3 = s[31:24];
      #1;
      if (d0 !== absdiff(x0, y0) || d1 !== absdiff(x1, y1) || d2 !== absdiff(x2, y2) || d3 !== absdiff(x3, y3)) begin
        $display("case %0d: lanes gave %0d,%0d,%0d,%0d, expected %0d,%0d,%0d,%0d", n, d0, d1, d2, d3,
                 absdiff(x0, y0), absdiff(x1, y1), absdiff(x2, y2), absdiff(x3, y3));
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
