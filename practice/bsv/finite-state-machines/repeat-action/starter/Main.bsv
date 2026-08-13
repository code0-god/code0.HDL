package Main;

import StmtFSM::*;

function Stmt repeatIncrement(Reg#(UInt#(8)) count);
  return seq
    repeat (3) seq
      count <= count + 1;
    endseq
  endseq;
endfunction

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(8)) count <- mkReg(0);
  FSM controller <- mkFSM(repeatIncrement(count));
  Reg#(Bool) started <- mkReg(False);

  rule start (!started);
    controller.start;
    started <= True;
  endrule

  rule finish (started && controller.done);
    $display("count = %0d", count);
    $finish(0);
  endrule
endmodule

endpackage
