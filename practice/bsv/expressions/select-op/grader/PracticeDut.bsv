package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(4) selectOp(Bit#(2) sel, Bit#(4) a, Bit#(4) b);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(4) selectOp(Bit#(2) sel, Bit#(4) a, Bit#(4) b) = Main::selectOp(sel, a, b);
endmodule

endpackage
