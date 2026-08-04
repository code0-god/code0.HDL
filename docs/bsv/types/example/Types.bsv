package Types;

// A type synonym names an existing type. It introduces no new type:
// Byte and Bit#(8) are interchangeable everywhere.
typedef Bit#(8) Byte;

// An enum introduces a new type whose values are the listed labels.
// deriving supplies the instances the compiler needs to store it in
// hardware (Bits), compare it (Eq), and print it (FShow).
typedef enum { Fetch, Decode, Execute } Stage deriving (Bits, Eq, FShow);

// A struct groups named fields.
typedef struct {
  Byte   addr;
  Bool   write;
} Request deriving (Bits, Eq, FShow);

// A tagged union holds exactly one of its alternatives, and remembers which.
typedef union tagged {
  Byte Immediate;
  Byte Register;
} Operand deriving (Bits, Eq, FShow);

(* synthesize *)
module mkTop(Empty);

  rule show;
    Byte     b   = 8'd200;
    Stage    st  = Decode;
    Request  req = Request { addr: 8'h40, write: True };
    Operand  op  = tagged Register 8'd7;

    $display("b        = %0d", b);
    $display("stage    = ", fshow(st));
    $display("request  = ", fshow(req));
    $display("operand  = ", fshow(op));

    // A tagged union is read by matching on the tag.
    case (op) matches
      tagged Immediate .v : $display("immediate value %0d", v);
      tagged Register  .r : $display("register number %0d", r);
    endcase

    // valueOf lifts a numeric type into a value.
    $display("bits in a Byte = %0d", valueOf(SizeOf#(Byte)));
    $finish(0);
  endrule

endmodule

endpackage
