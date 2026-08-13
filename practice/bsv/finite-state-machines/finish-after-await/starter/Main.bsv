package Main;

import StmtFSM::*;

function Stmt waitForReady(
  Reg#(Bool) ready,
  Reg#(Bit#(8)) result,
  Reg#(Bool) done
);
  return seq
    done <= True;
    await (ready);
    result <= 8'h2a;
  endseq;
endfunction

(* synthesize *)
module mkTop(Empty);
  Reg#(Bool) ready <- mkReg(False);
  Reg#(Bit#(8)) result <- mkReg(0);
  Reg#(Bool) done <- mkReg(False);
  Reg#(UInt#(4)) cycle <- mkReg(0);
  FSM controller <- mkFSM(waitForReady(ready, result, done));
  Reg#(Bool) started <- mkReg(False);

  rule start (!started);
    controller.start;
    started <= True;
  endrule

  rule advance;
    cycle <= cycle + 1;
    if (cycle == 3) ready <= True;
  endrule

  rule finish (done);
    $display("result = %02h", result);
    $finish(0);
  endrule
endmodule

endpackage
