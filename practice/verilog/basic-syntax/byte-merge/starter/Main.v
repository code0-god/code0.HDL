// Replace the bits of old_byte that mask selects with the same bits of new_byte.
module byte_merge (
  input  [7:0] old_byte,
  input  [7:0] new_byte,
  input  [7:0] mask,
  output [7:0] merged
);
  wire [7:0] kept;
  wire [3:0] taken;

  assign kept   = old_byte & ~mask;
  assign taken  = new_byte & mask;
  assign merged = kept | taken;
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg  [7:0] old_byte = 0, new_byte = 0, mask = 0;
  wire [7:0] merged;

  byte_merge dut (.old_byte(old_byte), .new_byte(new_byte), .mask(mask), .merged(merged));

  initial begin
    old_byte = 8'hF0; new_byte = 8'h0F; mask = 8'h0F;
    #1 $display("old=%h new=%h mask=%h merged=%h", old_byte, new_byte, mask, merged);
    old_byte = 8'h00; new_byte = 8'hFF; mask = 8'hF0;
    #1 $display("old=%h new=%h mask=%h merged=%h", old_byte, new_byte, mask, merged);
    old_byte = 8'hAA; new_byte = 8'h55; mask = 8'hFF;
    #1 $display("old=%h new=%h mask=%h merged=%h", old_byte, new_byte, mask, merged);
    $finish;
  end
endmodule
