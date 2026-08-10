package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) zeroExtendNibble(Bit#(4) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) zeroExtendNibble(Bit#(4) value) = Main::zeroExtendNibble(value);
endmodule

endpackage
