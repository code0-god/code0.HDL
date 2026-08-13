package RepeatLoop;

import StmtFSM::*;

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(8)) count <- mkReg(0);

  Stmt process = seq
    // The repeat count determines how many times the body executes.
    repeat (4) seq
      count <= count + 1;
    endseq
  endseq;

  FSM controller <- mkFSM(process);
  Reg#(Bool) started <- mkReg(False);

  rule start (!started);
    controller.start;
    started <= True;
  endrule

  rule finish (started && controller.done);
    $display("count=%0d", count);
    $finish(0);
  endrule
endmodule

endpackage
