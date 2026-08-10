package Main;

interface AtomicPair;
  method Action load(Bit#(4) newLeft, Bit#(4) newRight);
  method Action start;
  method Bit#(4) left;
  method Bit#(4) right;
endinterface

module mkAtomicUpdate(AtomicPair);
  Reg#(Bit#(4)) leftReg <- mkReg(1);
  Reg#(Bit#(4)) rightReg <- mkReg(9);
  Reg#(Bool) started <- mkReg(False);

  rule update (started);
    leftReg <= rightReg;
    rightReg <= leftReg;
    started <= False;
  endrule

  method Action load(Bit#(4) newLeft, Bit#(4) newRight) if (!started);
    leftReg <= newLeft;
    rightReg <= newRight;
  endmethod

  method Action start if (!started);
    started <= True;
  endmethod

  method Bit#(4) left = leftReg;
  method Bit#(4) right = rightReg;
endmodule

endpackage
