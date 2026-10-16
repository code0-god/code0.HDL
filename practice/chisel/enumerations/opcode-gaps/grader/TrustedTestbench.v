module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [6:0] raw;
  wire       valid, memory, control;
  wire [6:0] bits;
  integer    x;
  reg        ev, em, ec;

  OpcodeDecode dut (.clock(clock), .reset(reset), .io_raw(raw), .io_valid(valid), .io_bits(bits),
                    .io_memory(memory), .io_control(control));

  initial begin
    #1 reset = 0;
    for (x = 0; x < 128; x = x + 1) begin
      raw = x; #1;
      em = (x == 7'h03) || (x == 7'h23);
      ec = (x == 7'h63) || (x == 7'h6f);
      ev = em || ec || (x == 7'h13);
      if (valid !== ev) begin
        $display("case 0x%02h: expected valid %0d, got %0d", raw, ev, valid);
        $finish(1);
      end
      if (memory !== em) begin
        $display("case 0x%02h: expected memory %0d, got %0d", raw, em, memory);
        $finish(1);
      end
      if (control !== ec) begin
        $display("case 0x%02h: expected control %0d, got %0d", raw, ec, control);
        $finish(1);
      end
      if (bits !== x) begin
        $display("case 0x%02h: expected bits to pass through, got 0x%02h", raw, bits);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
