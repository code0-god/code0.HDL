package SequentialActions;

import StmtFSM::*;

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(8)) value <- mkReg(0);

  // Each action becomes a separate sequential FSM step.
  Stmt process = seq
    value <= 3;
    // The second step reads the value committed by the first step.
    value <= value + 4;
  endseq;

  FSM controller <- mkFSM(process);
  Reg#(Bool) started <- mkReg(False);

  rule start (!started);
    controller.start;
    started <= True;
  endrule

  rule finish (started && controller.done);
    $display("value=%0d", value);
    $finish(0);
  endrule
endmodule

endpackage
