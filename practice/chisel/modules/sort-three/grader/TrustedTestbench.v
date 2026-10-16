module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] a, b, c;
  wire [7:0] min, mid, max;
  reg  [7:0] vals [0:9];
  reg  [7:0] s0, s1, s2, t;
  integer i, j, k;

  Sort3 dut (
    .clock(clock), .reset(reset),
    .io_in_0(a), .io_in_1(b), .io_in_2(c),
    .io_min(min), .io_mid(mid), .io_max(max)
  );

  initial begin
    vals[0] = 0;   vals[1] = 1;   vals[2] = 2;   vals[3] = 3;   vals[4] = 7;
    vals[5] = 8;   vals[6] = 100; vals[7] = 200; vals[8] = 254; vals[9] = 255;
    #1 reset = 0;
    for (i = 0; i < 10; i = i + 1)
      for (j = 0; j < 10; j = j + 1)
        for (k = 0; k < 10; k = k + 1) begin
          a = vals[i]; b = vals[j]; c = vals[k]; #1;
          s0 = a; s1 = b; s2 = c;
          if (s0 > s1) begin t = s0; s0 = s1; s1 = t; end
          if (s1 > s2) begin t = s1; s1 = s2; s2 = t; end
          if (s0 > s1) begin t = s0; s0 = s1; s1 = t; end
          if (min !== s0 || mid !== s1 || max !== s2) begin
            $display("case in=%0d,%0d,%0d: expected %0d,%0d,%0d, got %0d,%0d,%0d", a, b, c, s0, s1, s2, min, mid, max);
            $finish(1);
          end
        end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
