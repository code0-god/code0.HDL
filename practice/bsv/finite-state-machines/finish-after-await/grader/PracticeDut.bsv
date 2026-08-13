package PracticeDut;

import Main::*;
import StmtFSM::*;

interface PracticeDut;
  method Action start;
  method Action releaseReady;
  method Bool fsmDone;
  method Bool doneFlag;
  method Bit#(8) result;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  Reg#(Bool) readyReg <- mkReg(False);
  Reg#(Bit#(8)) resultReg <- mkReg(0);
  Reg#(Bool) doneReg <- mkReg(False);
  FSM controller <- mkFSM(waitForReady(readyReg, resultReg, doneReg));

  method Action start if (controller.done);
    readyReg <= False;
    resultReg <= 0;
    doneReg <= False;
    controller.start;
  endmethod

  method Action releaseReady;
    readyReg <= True;
  endmethod

  method Bool fsmDone = controller.done;
  method Bool doneFlag = doneReg;
  method Bit#(8) result = resultReg;
endmodule

endpackage
