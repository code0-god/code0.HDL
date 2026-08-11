package PracticeDut;

import Main::*;

interface PracticeDut;
  method Stage nextStage(Stage current, Bool stall);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Stage nextStage(Stage current, Bool stall) = Main::nextStage(current, stall);
endmodule

endpackage
