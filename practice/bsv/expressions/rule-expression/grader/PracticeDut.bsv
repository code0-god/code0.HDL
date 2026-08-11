package PracticeDut;

import Main::*;

interface PracticeDut;
  method UInt#(4) lower;
  method UInt#(4) upper;
endinterface

module mkPracticeDut(PracticeDut);
  Reg#(UInt#(4)) lowerCount <- mkReg(0);
  Reg#(UInt#(4)) upperCount <- mkReg(0);

  addRules(countToBound(lowerCount, 3));
  addRules(countToBound(upperCount, 6));

  method UInt#(4) lower = lowerCount;
  method UInt#(4) upper = upperCount;
endmodule

endpackage
