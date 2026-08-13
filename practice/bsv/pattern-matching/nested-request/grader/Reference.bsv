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
  case (packet) matches
    tagged Data (Request { payload: .value }): return value;
    tagged Flush: return 8'h00;
  endcase
endfunction

endpackage
