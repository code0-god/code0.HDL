package TaggedUnion;

// A tagged union holds exactly one of its alternatives, and remembers which.
// Tag names start uppercase. The two alternatives have deliberately
// different widths.
typedef union tagged {
  Bit#(8) Immediate;
  Bit#(3) Register;
} Operand deriving (Bits, Eq, FShow);

(* synthesize *)
module mkTop(Empty);

  rule show;
    Operand fromRegister  = tagged Register 3'd7;
    Operand fromImmediate = tagged Immediate 8'd200;

    $display("register  = ", fshow(fromRegister));
    $display("immediate = ", fshow(fromImmediate));
    // 1 tag bit plus the largest member, which is Immediate at 8 bits.
    $display("width     = %0d", valueOf(SizeOf#(Operand)));
    $finish(0);
  endrule

endmodule

endpackage
