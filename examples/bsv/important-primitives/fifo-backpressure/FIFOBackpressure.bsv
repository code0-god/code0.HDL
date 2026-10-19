package FIFOBackpressure;

import FIFO::*;

(* synthesize *)
module mkTop(Empty);
  FIFO#(UInt#(8)) queue <- mkSizedFIFO(2);
  Reg#(UInt#(8)) cycle <- mkReg(0);
  Reg#(UInt#(8)) sent <- mkReg(0);

  rule tick;
    cycle <= cycle + 1;
  endrule

  // No full test here: enq's implicit condition stops this rule while the queue is full.
  rule produce (sent < 4);
    queue.enq(sent);
    sent <= sent + 1;
    $display("cycle %0d: enq %0d", cycle, sent);
  endrule

  // The explicit guard opens at cycle 3; deq still waits for an entry.
  rule consume (cycle >= 3);
    queue.deq;
    $display("cycle %0d: deq %0d", cycle, queue.first);
  endrule

  rule stop (cycle == 9);
    $display("cycle %0d: stop", cycle);
    $finish(0);
  endrule
endmodule

endpackage
