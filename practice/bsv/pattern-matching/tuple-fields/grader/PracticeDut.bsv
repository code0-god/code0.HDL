package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) joinFields(Bit#(4) upper, Bit#(4) lower);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) joinFields(Bit#(4) upper, Bit#(4) lower) =
    Main::joinFields(tuple2(upper, lower));
endmodule

endpackage
