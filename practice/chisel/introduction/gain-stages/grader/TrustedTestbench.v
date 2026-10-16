module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] in = 0;
  wire [7:0] x4p3;
  wire [7:0] x2p1;
  integer    i;

  Gains dut (.clock(clock), .reset(reset), .io_in(in), .io_x4p3(x4p3), .io_x2p1(x2p1));

  always #5 clock = ~clock;

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    for (i = 0; i < 256; i = i + 1) begin
      in = i;
      #1;
      if (x4p3 !== ((i * 4 + 3) & 255)) begin
        $display("case 1: in=%0d expected x4p3=%0d, got %0d", i, (i * 4 + 3) & 255, x4p3);
        $finish(1);
      end
      if (x2p1 !== ((i * 2 + 1) & 255)) begin
        $display("case 2: in=%0d expected x2p1=%0d, got %0d", i, (i * 2 + 1) & 255, x2p1);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
