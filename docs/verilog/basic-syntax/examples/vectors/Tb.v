module tb;
  reg  [7:0]  data;
  wire [3:0]  high;
  wire        lsb;
  wire [10:0] framed;
  wire [7:0]  repeated;
  wire [3:0]  narrow;
  wire [11:0] wide;

  bit_fields dut (
    .data(data), .high(high), .lsb(lsb), .framed(framed),
    .repeated(repeated), .narrow(narrow), .wide(wide)
  );

  initial begin
    data = 8'b1100_0101;
    // Give continuous assignments a time step to settle before printing.
    #1;
    $display("SELECT high=%b lsb=%b", high, lsb);
    $display("CONCAT framed=%b repeated=%b", framed, repeated);
    $display("RESIZE narrow=%b wide=%b", narrow, wide);
    data = 8'hFF;
    #1;
    $display("FOLLOW high=%b framed=%b", high, framed);
    $finish;
  end
endmodule
