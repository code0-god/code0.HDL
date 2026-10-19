package EnumType;

// An enum introduces a new type whose values are the listed labels.
// deriving supplies the instances the compiler needs to store it in
// hardware (Bits), compare it (Eq), and print it (FShow).
typedef enum { Fetch, Decode, Execute } Stage deriving (Bits, Eq, FShow);

(* synthesize *)
module mkTop(Empty);

  rule show;
    Stage current = Decode;

    // fshow prints the label; pack shows the encoding the compiler chose.
    $display("label    = ", fshow(current));
    $display("encoding = %b", pack(current));
    $display("is Decode = ", fshow(current == Decode));
    $display("width     = %0d", valueOf(SizeOf#(Stage)));
    $finish(0);
  endrule

endmodule

endpackage
