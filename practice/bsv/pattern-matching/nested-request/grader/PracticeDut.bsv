package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) payloadOrZero(Packet packet);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) payloadOrZero(Packet packet) = Main::payloadOrZero(packet);
endmodule

endpackage
