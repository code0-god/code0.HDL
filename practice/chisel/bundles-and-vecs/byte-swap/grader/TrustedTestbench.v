module practice_tb;
  reg         clock = 0;
  reg         reset = 1;
  reg  [31:0] word;
  wire [31:0] swapped;
  reg  [31:0] expected;
  integer n, seed;

  ByteSwap dut (.clock(clock), .reset(reset), .io_word(word), .io_swapped(swapped));

  task check;
    begin
      #1;
      expected = {word[7:0], word[15:8], word[23:16], word[31:24]};
      if (swapped !== expected) begin
        $display("case word=%h: expected %h, got %h", word, expected, swapped);
        $finish(1);
      end
    end
  endtask

  initial begin
    #1 reset = 0;
    for (n = 0; n < 32; n = n + 1) begin
      word = 32'h1 << n; check;
    end
    word = 32'h00000000; check;
    word = 32'hffffffff; check;
    word = 32'h01020304; check;
    seed = 7;
    for (n = 0; n < 500; n = n + 1) begin
      word = $random(seed); check;
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
