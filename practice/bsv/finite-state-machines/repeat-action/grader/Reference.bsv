package Main;

import StmtFSM::*;

function Stmt repeatIncrement(Reg#(UInt#(8)) count);
  return seq
    repeat (4) seq
      count <= count + 1;
    endseq
  endseq;
endfunction

endpackage
