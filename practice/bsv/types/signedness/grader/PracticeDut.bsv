package PracticeDut;

import Main::*;

interface PracticeDut;
  method Int#(8) asSignedByte(Bit#(4) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Int#(8) asSignedByte(Bit#(4) value) = Main::asSignedByte(value);
endmodule

endpackage
