package Main;

export Gate(..), mkGate;

interface Gate;
  method Action admit;
  method Bit#(8) admitted;
endinterface

Bit#(8) capacity = 4;

module mkGate(Gate);
  Reg#(Bit#(8)) seated <- mkReg(0);

  method Action admit if (seated < capacity);
    seated <= seated + 1;
  endmethod

  method Bit#(8) admitted = seated;
endmodule

endpackage
