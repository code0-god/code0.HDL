package Main;

interface PracticeDut;
  method Action request(Bit#(8) amount, Bool boost);
  method Bit#(8) result;
  method Bit#(4) boostCount;
  method Bit#(4) offsetCount;
  method Bool busy;
endinterface

module mkPracticeDut(PracticeDut);
  Reg#(Bit#(8)) amountReg <- mkReg(0);
  Reg#(Bool) boostReg <- mkReg(False);
  Reg#(Bit#(8)) resultReg <- mkReg(0);
  Reg#(Bit#(4)) boostCountReg <- mkReg(0);
  Reg#(Bit#(4)) offsetCountReg <- mkReg(0);
  Reg#(Bool) pending <- mkReg(False);

  rule applyBoost (pending && boostReg);
    resultReg <= amountReg << 1;
    boostCountReg <= boostCountReg + 1;
    pending <= False;
  endrule

  rule applyOffset (pending && !boostReg);
    resultReg <= amountReg + 8'd5;
    offsetCountReg <= offsetCountReg + 1;
    pending <= False;
  endrule

  method Action request(Bit#(8) amount, Bool boost) if (!pending);
    amountReg <= amount;
    boostReg <= boost;
    pending <= True;
  endmethod

  method Bit#(8) result = resultReg;
  method Bit#(4) boostCount = boostCountReg;
  method Bit#(4) offsetCount = offsetCountReg;
  method Bool busy = pending;
endmodule

endpackage
