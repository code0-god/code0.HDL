package Main;

import FIFOF::*;

interface QueuedConsumer;
  method Action put(Bit#(8) value);
  method Action start;
  method Bool done;
  method Bit#(8) result;
endinterface

module mkQueuedConsumer(QueuedConsumer);
  FIFOF#(Bit#(8)) queue <- mkSizedFIFOF(2);
  Reg#(Bool) active <- mkReg(False);
  Reg#(Bool) doneReg <- mkReg(False);
  Reg#(Bit#(8)) resultReg <- mkReg(0);

  (* no_implicit_conditions *)
  rule consume (active);
    queue.deq;
    resultReg <= queue.first;
    active <= False;
    doneReg <= True;
  endrule

  method Action put(Bit#(8) value);
    queue.enq(value);
  endmethod

  method Action start if (!active);
    active <= True;
    doneReg <= False;
  endmethod

  method Bool done = doneReg;
  method Bit#(8) result = resultReg;
endmodule

(* synthesize *)
module mkTop(Empty);
  QueuedConsumer consumer <- mkQueuedConsumer;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule fill (step == 0);
    consumer.put(8'h7c);
    step <= 1;
  endrule

  rule start (step == 1);
    consumer.start;
    step <= 2;
  endrule

  rule show (step == 2 && consumer.done);
    $display("result = %h", consumer.result);
    $finish(0);
  endrule
endmodule

endpackage
