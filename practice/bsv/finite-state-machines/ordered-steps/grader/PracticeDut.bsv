package PracticeDut;

import Main::*;
import StmtFSM::*;

interface PracticeDut;
  method Action start;
  method Bool done;
  method UInt#(8) value;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  Reg#(UInt#(8)) valueReg <- mkReg(0);
  FSM controller <- mkFSM(orderedSteps(valueReg));

  method Action start if (controller.done);
    valueReg <= 0;
    controller.start;
  endmethod

  method Bool done = controller.done;
  method UInt#(8) value = valueReg;
endmodule

endpackage
