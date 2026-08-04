// A line comment runs to the end of the line.

/* A block comment can span
   several lines. It does not nest. */

package Lexical;

// Identifiers starting with a capital letter name types, interfaces,
// packages and enum labels. Everything else starts lowercase.
typedef enum { Idle, Busy } State deriving (Bits, Eq, FShow);

(* synthesize *)
module mkTop(Empty);

  // A sized literal states its width and base: width'base value.
  Bit#(8)  byteValue  = 8'd42;      // decimal
  Bit#(8)  mask       = 8'b1010_1010;  // binary, underscores for grouping
  Bit#(16) address    = 16'hBEEF;   // hexadecimal
  Bit#(6)  octal      = 6'o52;      // octal

  // An unsized literal takes its width from context.
  Bit#(8) fromUnsized = 7;

  // '0 and '1 fill every bit of whatever width is required.
  Bit#(12) allZeros = '0;
  Bit#(12) allOnes  = '1;

  State current = Busy;

  rule show;
    $display("byteValue   = %0d", byteValue);
    $display("mask        = %b", mask);
    $display("address     = %h", address);
    $display("octal       = %0d", octal);
    $display("fromUnsized = %0d", fromUnsized);
    $display("allZeros    = %h", allZeros);
    $display("allOnes     = %h", allOnes);
    $display("current     = ", fshow(current));
    $display("a string with a tab\tand a newline follows");
    $finish(0);
  endrule

endmodule

endpackage
