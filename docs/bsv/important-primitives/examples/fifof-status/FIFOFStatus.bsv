package FIFOFStatus;

import FIFOF::*;

(* synthesize *)
module mkTop(Empty);
  FIFOF#(Bit#(8)) queue <- mkSizedFIFOF(2);
  Reg#(UInt#(3)) step <- mkReg(0);

  rule enqueueFirst (step == 0);
    $display("empty: notFull=%0d notEmpty=%0d", queue.notFull, queue.notEmpty);
    queue.enq(8'haa);
    step <= 1;
  endrule

  rule enqueueSecond (step == 1);
    queue.enq(8'hbb);
    step <= 2;
  endrule

  // A two-entry FIFOF reports notFull false after two enqueues.
  rule removeOne (step == 2);
    $display("full: notFull=%0d notEmpty=%0d", queue.notFull, queue.notEmpty);
    queue.deq;
    step <= 3;
  endrule

  rule clearRest (step == 3);
    $display("one: notFull=%0d notEmpty=%0d", queue.notFull, queue.notEmpty);
    queue.clear;
    step <= 4;
  endrule

  rule finish (step == 4);
    $display("cleared: notFull=%0d notEmpty=%0d", queue.notFull, queue.notEmpty);
    $finish(0);
  endrule
endmodule

endpackage
