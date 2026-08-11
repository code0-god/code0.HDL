package OrderedRuleTransitions;

typedef enum { Idle, AddReady, DoubleReady } Phase
  deriving (Bits, Eq, FShow);

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(8)) value <- mkReg(10);
  Reg#(Bit#(8)) increment <- mkReg(3);
  Reg#(Phase) phase <- mkReg(AddReady);

  // Each phase enables exactly one rule, so scheduling does not need
  // an arbitrary priority.
  rule addFirst (phase == AddReady);
    value <= value + increment;
    phase <= DoubleReady;
  endrule

  // DoubleReady is an observable intermediate state between the two
  // atomic transitions.
  rule doubleSecond (phase == DoubleReady);
    value <= value << 1;
    phase <= Idle;
  endrule

  rule show (phase == Idle);
    $display("value = %0d", value);
    $finish(0);
  endrule
endmodule

endpackage
