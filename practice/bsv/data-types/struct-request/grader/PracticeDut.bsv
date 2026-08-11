package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) lastAddr(Bit#(8) addr, Bit#(4) length, Bool write);
  method Bit#(8) requestAddr(Bit#(8) addr, Bit#(4) length, Bool write);
  method Bit#(4) requestLength(Bit#(8) addr, Bit#(4) length, Bool write);
  method Bool requestWrite(Bit#(8) addr, Bit#(4) length, Bool write);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) lastAddr(Bit#(8) addr, Bit#(4) length, Bool write) =
    Main::lastAddr(Main::makeRequest(addr, length, write));
  method Bit#(8) requestAddr(Bit#(8) addr, Bit#(4) length, Bool write) =
    Main::makeRequest(addr, length, write).addr;
  method Bit#(4) requestLength(Bit#(8) addr, Bit#(4) length, Bool write) =
    Main::makeRequest(addr, length, write).length;
  method Bool requestWrite(Bit#(8) addr, Bit#(4) length, Bool write) =
    Main::makeRequest(addr, length, write).write;
endmodule

endpackage
