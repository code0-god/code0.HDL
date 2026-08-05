// A line comment runs to the end of the line.

/* A block comment can span several lines. It does not nest. */

package Lexical;

// Macro invocation substitutes its argument into the stored text.
`define DOUBLE(value) ((value) + (value))
`define USE_FEATURE

// Capitalized identifiers name packages, types, enum labels, union members,
// and typeclasses; other program identifiers start lowercase.
typedef enum { Idle, Busy } State deriving (Bits, Eq, FShow);

// A question mark is safe only where the result is never used.
function Bit#(4) decode(Bit#(2) code);
  case (code)
    0: return 4'h3;
    1: return 4'h7;
    default: return ?;
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);

  // Sized, unsized, and fill literals take their values or widths from their syntax and context.
  Bit#(8)  byteValue  = 8'd42;
  Bit#(8)  mask       = 8'b1010_1010;
  Bit#(16) address    = 16'hBEEF;
  Bit#(6)  octal      = 6'o52;
  Bit#(8)  fromUnsized = 7;
  Bit#(12) allZeros   = '0;
  Bit#(12) allOnes    = '1;
  Bit#(64) realBits   = $realtobits(3.125);
  Bit#(8)  macroValue = `DOUBLE(8'd6);

  // Conditional compilation keeps only the first matching branch.
`ifdef USE_FEATURE
  Bit#(8) conditionalValue = 8'hA5;
`else
  Bit#(8) conditionalValue = 8'h5A;
`endif

  rule show;
    $display("byteValue       = %0d", byteValue);
    $display("mask            = %b", mask);
    $display("address         = %h", address);
    $display("octal           = %0d", octal);
    $display("fromUnsized     = %0d", fromUnsized);
    $display("allZeros        = %h", allZeros);
    $display("allOnes         = %h", allOnes);
    $display("realBits        = %h", realBits);
    $display("macroValue      = %0d", macroValue);
    $display("decoded         = %0d", decode(1));
    $display("conditional     = %h", conditionalValue);
    $display("escaped string  = \"BSV\" \\");
    $finish(0);
  endrule

endmodule

endpackage
