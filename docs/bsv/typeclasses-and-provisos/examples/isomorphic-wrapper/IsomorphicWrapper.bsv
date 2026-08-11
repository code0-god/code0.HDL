package IsomorphicWrapper;

// A one-field struct is isomorphic to its field type, so compatible
// instances can be derived through the wrapper.
typedef struct {
  UInt#(8) amount;
} Credits deriving (Bits, Eq, FShow, Literal, Arith);

(* synthesize *)
module mkTop(Empty);
  rule show;
    // Credits is distinct from UInt#(8), but literals and arithmetic
    // reuse the field's behavior.
    Credits first = 5;
    Credits second = 7;
    Credits total = first + second;
    $display("total = ", fshow(total));
    $finish(0);
  endrule
endmodule

endpackage
