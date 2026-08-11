package PracticeDut;

import Main::*;

interface PracticeDut;
  method ActionValue#(UInt#(8)) issue;
  method UInt#(8) nextValue;
endinterface

module mkPracticeDut(PracticeDut);
  Reg#(UInt#(8)) next <- mkReg(40);

  method ActionValue#(UInt#(8)) issue;
    let ticket <- issueTicket(next);
    return ticket;
  endmethod

  method UInt#(8) nextValue = next;
endmodule

endpackage
