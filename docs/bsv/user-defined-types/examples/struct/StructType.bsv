package StructType;

// A struct groups named fields. Field names start lowercase.
typedef struct {
  Bit#(8) addr;
  Bool    write;
} Request deriving (Bits, Eq, FShow);

(* synthesize *)
module mkTop(Empty);

  rule show;
    Request req = Request { addr: 8'h40, write: True };

    // A field is read with dot notation.
    $display("addr    = %h", req.addr);
    $display("write   = ", fshow(req.write));
    $display("whole   = ", fshow(req));
    // The width is the sum of the field widths: 8 + 1.
    $display("width   = %0d", valueOf(SizeOf#(Request)));
    $finish(0);
  endrule

endmodule

endpackage
