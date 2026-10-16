module practice_tb;
  reg         clock = 0;
  reg         reset = 1;
  reg         in_valid;
  reg  [2:0]  in_channel;
  reg  [11:0] in_count;
  reg  [15:0] raw;
  wire [15:0] word;
  wire        out_valid;
  wire [2:0]  out_channel;
  wire [11:0] out_count;
  integer n, seed, r;

  StatusWord dut (
    .clock(clock), .reset(reset),
    .io_in_valid(in_valid), .io_in_channel(in_channel), .io_in_count(in_count),
    .io_word(word), .io_raw(raw),
    .io_out_valid(out_valid), .io_out_channel(out_channel), .io_out_count(out_count)
  );

  initial begin
    #1 reset = 0;
    seed = 11;
    for (n = 0; n < 600; n = n + 1) begin
      r = $random(seed);
      if (n < 16) r = (16'h1 << n) | ((16'h1 << n) << 16);
      in_valid = r[31]; in_channel = r[30:28]; in_count = r[27:16];
      raw = r[15:0];
      #1;
      if (word !== {in_valid, in_channel, in_count}) begin
        $display("case pack %0d: valid=%b channel=%0d count=%h gave word %h", n, in_valid, in_channel, in_count, word);
        $finish(1);
      end
      if (out_valid !== raw[15] || out_channel !== raw[14:12] || out_count !== raw[11:0]) begin
        $display("case unpack %0d: raw=%h gave valid=%b channel=%0d count=%h", n, raw, out_valid, out_channel, out_count);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
