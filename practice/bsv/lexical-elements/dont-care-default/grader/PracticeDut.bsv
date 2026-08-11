package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bool valid(Bit#(3) code);
  method Bit#(8) payload(Bit#(3) code);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bool valid(Bit#(3) code) = Main::decodeCommand(code).valid;
  method Bit#(8) payload(Bit#(3) code) = Main::decodeCommand(code).payload;
endmodule

endpackage
