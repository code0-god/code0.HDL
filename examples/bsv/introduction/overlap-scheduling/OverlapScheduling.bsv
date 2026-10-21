package OverlapScheduling;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(2)) phase <- mkReg(0);
  Reg#(Bit#(4)) left <- mkReg(0);
  Reg#(Bit#(4)) right <- mkReg(0);
  Reg#(Bit#(2)) winner <- mkReg(0);

  // Rule guards are explicit conditions; these Reg methods add no
  // state-dependent implicit readiness condition.
  // Both rules are ready in phase 0 and update disjoint ordinary Reg state.
  rule updateLeft (phase == 0);
    left <= 1;
  endrule

  rule updateRight (phase == 0);
    right <= 2;
  endrule

  // Both rules read and write winner in phase 1, creating a read/write cycle.
  // bsc makes a deterministic choice for this build; source order and
  // fairness are not language guarantees.
  rule chooseOne (phase == 1 && winner == 0);
    winner <= 1;
  endrule

  rule chooseTwo (phase == 1 && winner == 0);
    winner <= 2;
  endrule

  // Reads of an ordinary Reg are ordered before its write, so the ready
  // phase-specific rules can share a legal subset with this advance rule.
  rule advance (phase < 2);
    phase <= phase + 1;
  endrule

  rule report (phase == 2);
    $display("OVERLAP_SCHEDULING compatible=%0d,%0d winner=%0d",
             left, right, winner);
    $finish(0);
  endrule
endmodule

endpackage
