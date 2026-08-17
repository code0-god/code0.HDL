package Main;

import FIFOF::*;

interface ElasticQueue;
  method Action enq(Bit#(8) value);
  method ActionValue#(Bit#(8)) deq;
  method Bool canEnq;
  method Bool canDeq;
endinterface

module mkElasticQueue(ElasticQueue);
  FIFOF#(Bit#(8)) queue <- mkSizedFIFOF(2);

  method Action enq(Bit#(8) value);
    queue.enq(value);
  endmethod

  method ActionValue#(Bit#(8)) deq;
    queue.deq;
    return queue.first;
  endmethod

  method Bool canEnq = queue.notEmpty;
  method Bool canDeq = queue.notEmpty;
endmodule

(* synthesize *)
module mkTop(Empty);
  ElasticQueue queue <- mkElasticQueue;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule showEmpty (step == 0);
    $display("empty: canEnq = %0d canDeq = %0d", queue.canEnq, queue.canDeq);
    queue.enq(8'h12);
    step <= 1;
  endrule

  rule showOne (step == 1);
    $display("one: canEnq = %0d canDeq = %0d", queue.canEnq, queue.canDeq);
    queue.enq(8'h34);
    step <= 2;
  endrule

  rule showFull (step == 2);
    $display("full: canEnq = %0d canDeq = %0d", queue.canEnq, queue.canDeq);
    let first <- queue.deq;
    $display("first = %0h", first);
    step <= 3;
  endrule

  rule showAfterDeq (step == 3);
    $display("after deq: canEnq = %0d canDeq = %0d", queue.canEnq, queue.canDeq);
    let second <- queue.deq;
    $display("second = %0h", second);
    step <= 4;
  endrule

  rule showDrained (step == 4);
    $display("drained: canEnq = %0d canDeq = %0d", queue.canEnq, queue.canDeq);
    $finish(0);
  endrule
endmodule

endpackage
