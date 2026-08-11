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
  return req.addr + zeroExtend(req.length);
endfunction

endpackage
