package Main;

typedef struct {
  Bit#(2) channel;
  Bit#(8) payload;
} Request deriving (Bits, Eq, FShow);

typedef union tagged {
  Request Data;
  void Flush;
} Packet deriving (Bits, Eq, FShow);

function Bit#(8) payloadOrZero(Packet packet);
  // TODO: match Data and Flush, extracting only the payload field.
  return 8'h00;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Request request = Request { channel: 2, payload: 8'ha5 };
    $display("data = %02h", payloadOrZero(tagged Data request));
    $display("flush = %02h", payloadOrZero(tagged Flush));
    $finish(0);
  endrule
endmodule

endpackage
