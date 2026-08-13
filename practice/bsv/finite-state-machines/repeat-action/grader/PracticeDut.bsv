package PracticeDut;

import Main::*;
import StmtFSM::*;

interface PracticeDut;
  method Action start;
  method Bool done;
  method UInt#(8) count;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  Reg#(UInt#(8)) countReg <- mkReg(0);
  FSM controller <- mkFSM(repeatIncrement(countReg));

  method Action start if (controller.done);
    countReg <= 0;
    controller.start;
  endmethod

  method Bool done = controller.done;
  method UInt#(8) count = countReg;
endmodule

endpackage
