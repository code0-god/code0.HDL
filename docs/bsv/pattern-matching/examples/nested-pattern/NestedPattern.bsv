package NestedPattern;

typedef struct {
  Bit#(2) channel;
  Bit#(8) payload;
} Request deriving (Bits, Eq, FShow);

typedef union tagged {
  Request Data;
  void Flush;
} Packet deriving (Bits, Eq, FShow);

function Bit#(8) payloadOrZero(Packet packet);
  // The nested struct pattern binds only the field this function needs.
  case (packet) matches
    tagged Data (Request { payload: .value }): return value;
    tagged Flush: return 0;
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Request request = Request { channel: 2, payload: 8'ha5 };
    $display("data=%02h flush=%02h",
             payloadOrZero(tagged Data request),
             payloadOrZero(tagged Flush));
    $finish(0);
  endrule
endmodule

endpackage
