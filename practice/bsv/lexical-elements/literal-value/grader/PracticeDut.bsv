package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(16) literalConstant(Bit#(2) selector);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(16) literalConstant(Bit#(2) selector) = Main::literalConstant(selector);
endmodule

endpackage
