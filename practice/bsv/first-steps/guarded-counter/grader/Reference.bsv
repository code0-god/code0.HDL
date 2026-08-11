package Main;

interface GuardedCounter;
  method Action setLimit(Bit#(4) newLimit);
  method Bit#(4) value;
  method Bool atLimit;
endinterface

module mkGuardedCounter(GuardedCounter);
  Reg#(Bit#(4)) count <- mkReg(0);
  Reg#(Bit#(4)) limit <- mkReg(5);

  rule step (count < limit);
    count <= count + 1;
  endrule

  method Action setLimit(Bit#(4) newLimit);
    limit <= newLimit;
    count <= 0;
  endmethod

  method Bit#(4) value = count;
  method Bool atLimit = count == limit;
endmodule

endpackage
