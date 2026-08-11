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
    // TODO: continue to the state in which only doubleSecond is enabled.
    phase <= Idle;
  endrule

  // TODO: enable this rule only after addFirst has completed.
  rule doubleSecond (phase == AddReady);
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

(* synthesize *)
module mkTop(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) cycle <- mkReg(0);

  rule launch (cycle == 0);
    dut.start(10, 3);
    cycle <= 1;
  endrule

  rule advance (cycle > 0 && cycle < 4);
    cycle <= cycle + 1;
  endrule

  rule show (cycle == 4);
    $display("value = %0d, stage = %0d, busy = %0d",
             dut.value, dut.stage, dut.busy);
    $finish(0);
  endrule
endmodule

endpackage
