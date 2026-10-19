package Widths;

typedef enum { Fetch, Decode, Execute } Stage deriving (Bits, Eq);

typedef struct {
  Bit#(8) addr;
  Bool    write;
} Request deriving (Bits, Eq);

typedef union tagged {
  Bit#(8) Immediate;
  Bit#(3) Register;
} Operand deriving (Bits, Eq);

(* synthesize *)
module mkTop(Empty);

  rule show;
    // An enum takes as many bits as its label count needs.
    $display("Stage   = %0d", valueOf(SizeOf#(Stage)));
    // A struct is the sum of its fields.
    $display("Request = %0d", valueOf(SizeOf#(Request)));
    // A union is its tag plus its largest member, not the one it holds.
    $display("Operand = %0d", valueOf(SizeOf#(Operand)));
    $finish(0);
  endrule

endmodule

endpackage
