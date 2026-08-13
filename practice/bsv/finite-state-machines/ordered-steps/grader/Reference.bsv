package Main;

import StmtFSM::*;

function Stmt orderedSteps(Reg#(UInt#(8)) value);
  return seq
    value <= 3;
    value <= value + 4;
  endseq;
endfunction

endpackage
