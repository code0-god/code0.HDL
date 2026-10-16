module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] in = 0;
  wire [7:0] x10;
  wire [7:0] x7;
  integer    i;

  Scalers dut (.clock(clock), .reset(reset), .io_in(in), .io_x10(x10), .io_x7(x7));

  always #5 clock = ~clock;

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    for (i = 0; i < 256; i = i + 1) begin
      in = i;
      #1;
      if (x10 !== ((i * 10) & 255)) begin
        $display("case 1: in=%0d expected x10=%0d, got %0d", i, (i * 10) & 255, x10);
        $finish(1);
      end
      if (x7 !== ((i * 7) & 255)) begin
        $display("case 2: in=%0d expected x7=%0d, got %0d", i, (i * 7) & 255, x7);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
