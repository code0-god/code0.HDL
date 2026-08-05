package Types;

// deriving asks the compiler to write the standard implementations for a
// type: Bits to convert it to and from bits, Eq for == and !=, FShow for
// printing. User-defined types are covered in a later chapter; this one
// needs a type to convert, compare and print.
typedef enum { Low, Normal, Urgent } Severity deriving (Bits, Eq, FShow);

// A polymorphic function. The type variable t is fixed at each call site,
// not here. The proviso is what makes the body legal: pack is defined only
// on types in the Bits class, and Bits#(t, n) also names their width n,
// which is where the return type gets its width from.
function Bit#(n) bitsOf(t x) provisos (Bits#(t, n));
  return pack(x);
endfunction

// A size-relationship proviso. m is not free: it is pinned to n + 4, so
// every call site can be width-checked at compile time.
function Bit#(m) pad0101(Bit#(n) x) provisos (Add#(n, 4, m));
  return { x, 4'b0101 };
endfunction

(* synthesize *)
module mkTop(Empty);

  rule show;
    Severity s = Urgent;

    // == exists because of deriving (Eq).
    if (s == Urgent) $display("urgent");

    // fshow exists because of deriving (FShow): the label, not the encoding.
    $display("severity     = ", fshow(s));

    // One function, two argument types. Each call fixes t on its own.
    $display("bits of s    = %0d", bitsOf(s));
    $display("bits of True = %0d", bitsOf(True));

    // n is 4 here, so the proviso fixes m at 8.
    Bit#(4) nibble = 4'b1100;
    Bit#(8) padded = pad0101(nibble);
    $display("padded       = %b", padded);

    // A numeric type is a type, so it cannot be printed. valueOf brings one
    // down to an Integer.
    $display("width Severity = %0d", valueOf(SizeOf#(Severity)));
    $display("width Bool     = %0d", valueOf(SizeOf#(Bool)));
    $finish(0);
  endrule

endmodule

endpackage
