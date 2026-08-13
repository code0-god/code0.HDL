package Main;

import StmtFSM::*;

function Stmt waitForReady(
  Reg#(Bool) ready,
  Reg#(Bit#(8)) result,
  Reg#(Bool) done
);
  return seq
    await (ready);
    result <= 8'h2a;
    done <= True;
  endseq;
endfunction

endpackage
