module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] base;
  reg  [3:0] delta;
  wire [7:0] addr;
  integer x, d, expected;

  SignedOffset dut (.clock(clock), .reset(reset), .io_base(base), .io_delta(delta), .io_addr(addr));

  initial begin
    #1 reset = 0;
    for (x = 0; x < 256; x = x + 1) begin
      for (d = -8; d < 8; d = d + 1) begin
        base = x; delta = d; #1;
        expected = (x + d + 256) % 256;
        if (addr !== expected) begin
          $display("case %0d + (%0d): expected %0d, got %0d", x, d, expected, addr);
          $finish(1);
        end
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
