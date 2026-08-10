package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) valueOrZero(Maybe#(Bit#(8)) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) valueOrZero(Maybe#(Bit#(8)) value) = Main::valueOrZero(value);
endmodule

endpackage
