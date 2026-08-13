package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(4) decodeSmall(Bit#(8) instruction);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(4) decodeSmall(Bit#(8) instruction) = Main::decodeSmall(instruction);
endmodule

endpackage
