module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        en = 0;
  reg  [7:0] ir = 0, ig = 0, ib = 0;
  wire [7:0] r, g, b;
  reg  [7:0] hr, hg, hb;
  integer    i, n;
  reg [31:0] lfsr;

  PixelHold dut (.clock(clock), .reset(reset), .io_en(en), .io_in_r(ir), .io_in_g(ig), .io_in_b(ib),
                 .io_out_r(r), .io_out_g(g), .io_out_b(b));

  always #5 clock = ~clock;

  initial begin
    n = 0;
    lfsr = 32'h1d872b41;
    @(posedge clock);
    @(posedge clock);
    @(negedge clock);
    reset = 0;
    en = 1; ir = 8'h12; ig = 8'h34; ib = 8'h56;
    @(posedge clock);
    hr = ir; hg = ig; hb = ib;
    for (i = 0; i < 80; i = i + 1) begin
      @(negedge clock);
      lfsr = {lfsr[30:0], lfsr[31] ^ lfsr[21] ^ lfsr[1] ^ lfsr[0]};
      en = (i < 8) ? 0 : ((i % 5 == 0) || lfsr[3]);
      ir = lfsr[7:0]; ig = lfsr[15:8]; ib = lfsr[23:16];
      #1;
      if (r !== hr || g !== hg || b !== hb) begin
        $display("case %0d: expected %02h,%02h,%02h, got %02h,%02h,%02h", n, hr, hg, hb, r, g, b);
        $finish(1);
      end
      @(posedge clock);
      if (en) begin hr = ir; hg = ig; hb = ib; end
      n = n + 1;
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
