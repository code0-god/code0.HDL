package IntegerLiterals;

(* synthesize *)
module mkTop(Empty);

  // Sized literals carry their width and base in the literal itself.
  Bit#(8)  decimal = 8'd42;
  // Underscores between digits do not change the value.
  Bit#(8)  binary  = 8'b1010_1010;
  Bit#(16) hex     = 16'hBEEF;
  // An underscore immediately after a base marker is also ignored.
  Bit#(16) hexLeadingUnderscore = 16'h_BEEF;
  Bit#(6)  octal   = 6'o52;

  // An unsized literal starts as Integer and converts to the required type.
  Bit#(8) unsized = 125;

  // Fill literals set every bit of whatever width the context requires.
  Bit#(12) zeros = '0;
  Bit#(12) ones  = '1;

  rule show;
    $display("8'd42          = %0d", decimal);
    $display("8'b1010_1010   = %b", binary);
    $display("16'hBEEF       = %h", hex);
    $display("16'h_BEEF      = %0d", hexLeadingUnderscore);
    $display("6'o52          = %0d", octal);
    $display("unsized 125    = %0d", unsized);
    $display("'0 in Bit#(12) = %h", zeros);
    $display("'1 in Bit#(12) = %h", ones);
    $finish(0);
  endrule

endmodule

endpackage
