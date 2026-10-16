module tb;
  reg  [7:0] a8, b8;
  wire [7:0] short8, full8;
  wire [8:0] total8;
  reg  [3:0] a4, b4;
  wire [3:0] short4, full4;
  wire [4:0] total4;

  average #(.W(8)) wide   (.a(a8), .b(b8), .avg_short(short8), .avg_full(full8), .total(total8));
  average #(.W(4)) narrow (.a(a4), .b(b4), .avg_short(short4), .avg_full(full4), .total(total4));

  initial begin
    a8 = 8'd100; b8 = 8'd50;  a4 = 4'd6;  b4 = 4'd4;
    #1 $display("W8 %0d,%0d short=%0d full=%0d total=%0d", a8, b8, short8, full8, total8);
    $display("W4 %0d,%0d short=%0d full=%0d total=%0d", a4, b4, short4, full4, total4);
    a8 = 8'd200; b8 = 8'd100; a4 = 4'd12; b4 = 4'd10;
    #1 $display("W8 %0d,%0d short=%0d full=%0d total=%0d", a8, b8, short8, full8, total8);
    $display("W4 %0d,%0d short=%0d full=%0d total=%0d", a4, b4, short4, full4, total4);
    $finish;
  end
endmodule
