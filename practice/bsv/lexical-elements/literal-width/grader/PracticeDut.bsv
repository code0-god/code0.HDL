package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) lowNibbleOf(Bit#(8) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) lowNibbleOf(Bit#(8) value) = Main::lowNibbleOf(value);
endmodule

endpackage
