package AwaitCompletion;

import StmtFSM::*;

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(4)) cycle <- mkReg(0);
  Reg#(Bool) ready <- mkReg(False);
  Reg#(Bit#(8)) result <- mkReg(0);

  rule advance;
    cycle <= cycle + 1;
    if (cycle == 3) ready <= True;
  endrule

  Stmt process = seq
    // The FSM remains at await until ready is true.
    await (ready);
    result <= 8'h2a;
  endseq;

  FSM controller <- mkFSM(process);
  Reg#(Bool) started <- mkReg(False);

  rule start (!started);
    controller.start;
    started <= True;
  endrule

  // done becomes true only after the final action completes.
  rule finish (started && controller.done);
    $display("cycle=%0d result=%02h", cycle, result);
    $finish(0);
  endrule
endmodule

endpackage
