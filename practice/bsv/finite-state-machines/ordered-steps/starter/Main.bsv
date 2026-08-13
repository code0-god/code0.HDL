package Main;

import StmtFSM::*;

function Stmt orderedSteps(Reg#(UInt#(8)) value);
  // TODO: return a seq statement that writes 3, then adds 4.
  return seq
    noAction;
  endseq;
endfunction

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(8)) value <- mkReg(0);
  FSM controller <- mkFSM(orderedSteps(value));
  Reg#(Bool) started <- mkReg(False);

  rule start (!started);
    controller.start;
    started <= True;
  endrule

  rule finish (started && controller.done);
    $display("value = %0d", value);
    $finish(0);
  endrule
endmodule

endpackage
