package Main;

typedef struct {
  Bit#(8) addr;
  Bit#(4) length;
  Bool    write;
} Request deriving (Bits, Eq);

function Request makeRequest(Bit#(8) addr, Bit#(4) length, Bool write);
  return Request { addr: addr, length: length, write: write };
endfunction

function Bit#(8) lastAddr(Request req);
  return unpack(pack(req)[7:0]) + zeroExtend(req.length);
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Request req = makeRequest(8'h40, 4'd3, True);
    $display("addr     = %h", req.addr);
    $display("lastAddr = %h", lastAddr(req));
    $finish(0);
  endrule
endmodule

endpackage
