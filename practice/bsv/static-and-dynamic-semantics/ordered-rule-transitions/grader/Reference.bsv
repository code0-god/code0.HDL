package Main;

typedef enum { Idle, AddReady, DoubleReady } Phase
  deriving (Bits, Eq);

interface PracticeDut;
  method Action start(Bit#(8) seed, Bit#(8) increment);
  method Bit#(8) value;
  method Bit#(2) stage;
  method Bool busy;
endinterface

module mkPracticeDut(PracticeDut);
  Reg#(Bit#(8)) valueReg <- mkReg(0);
  Reg#(Bit#(8)) incrementReg <- mkReg(0);
  Reg#(Phase) phase <- mkReg(Idle);

  rule addFirst (phase == AddReady);
    valueReg <= valueReg + incrementReg;
    phase <= DoubleReady;
  endrule

  rule doubleSecond (phase == DoubleReady);
    valueReg <= valueReg << 1;
    phase <= Idle;
  endrule

  method Action start(Bit#(8) seed, Bit#(8) increment)
      if (phase == Idle);
    valueReg <= seed;
    incrementReg <= increment;
    phase <= AddReady;
  endmethod

  method Bit#(8) value = valueReg;
  method Bit#(2) stage = pack(phase);
  method Bool busy = phase != Idle;
endmodule

endpackage
