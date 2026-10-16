module practice_tb;
  reg  [7:0] old_byte, new_byte, mask;
  wire [7:0] merged;
  reg  [7:0] patterns [0:5];
  reg  [7:0] expected;
  integer m, i, j;

  byte_merge dut (.old_byte(old_byte), .new_byte(new_byte), .mask(mask), .merged(merged));

  initial begin
    patterns[0] = 8'h00; patterns[1] = 8'hFF; patterns[2] = 8'hA5;
    patterns[3] = 8'h5A; patterns[4] = 8'h3C; patterns[5] = 8'h81;
    for (m = 0; m < 256; m = m + 1) begin
      for (i = 0; i < 6; i = i + 1) begin
        for (j = 0; j < 6; j = j + 1) begin
          mask = m; old_byte = patterns[i]; new_byte = patterns[j]; #1;
          expected = (old_byte & ~mask) | (new_byte & mask);
          if (merged !== expected) begin
            $display("case %0d: old %h new %h mask %h expected %h, got %h",
                     m * 36 + i * 6 + j, old_byte, new_byte, mask, expected, merged);
            $finish(1);
          end
        end
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
