package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(4) lowNibble(Bit#(8) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(4) lowNibble(Bit#(8) value) = Main::lowNibble(value);
endmodule

endpackage
