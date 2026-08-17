package Main;

interface GuardedCounter;
  method Action setLimit(Bit#(4) newLimit);
  method Bit#(4) value;
  method Bool atLimit;
endinterface

module mkGuardedCounter(GuardedCounter);
  Reg#(Bit#(4)) count <- mkReg(0);
  Reg#(Bit#(4)) limit <- mkReg(5);

  rule step (count <= limit);
    count <= count + 1;
  endrule

  method Action setLimit(Bit#(4) newLimit);
    limit <= newLimit;
    count <= 0;
  endmethod

  method Bit#(4) value = count;
  method Bool atLimit = count == limit;
endmodule

(* synthesize *)
module mkTop(Empty);
  GuardedCounter counter <- mkGuardedCounter;
  Reg#(Bit#(4)) cycle <- mkReg(0);

  rule watch (cycle != 9);
    $display("cycle = %0d, value = %0d, atLimit = %0d",
             cycle, counter.value, counter.atLimit);
    cycle <= cycle + 1;
  endrule

  rule restart (cycle == 9);
    counter.setLimit(4'd2);
    cycle <= cycle + 1;
  endrule

  rule stop (cycle == 14);
    $finish(0);
  endrule
endmodule

endpackage
