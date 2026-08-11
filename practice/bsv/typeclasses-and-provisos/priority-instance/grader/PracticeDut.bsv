package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(2) resetPriority;
  method Bit#(2) readPriority;
  method Bit#(2) refreshPriority;
  method Bit#(2) writePriority;
  method Bit#(2) falsePriority;
  method Bit#(2) truePriority;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(2) resetPriority = Main::requestPriority(Reset);
  method Bit#(2) readPriority = Main::requestPriority(Read);
  method Bit#(2) refreshPriority = Main::requestPriority(Refresh);
  method Bit#(2) writePriority = Main::requestPriority(Write);
  method Bit#(2) falsePriority = Main::requestPriority(False);
  method Bit#(2) truePriority = Main::requestPriority(True);
endmodule

endpackage
