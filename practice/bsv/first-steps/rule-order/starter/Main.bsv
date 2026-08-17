package Main;

interface RuleOrder;
  method Bit#(8) total;
  method Bit#(8) emitted;
  method Bool filling;
endinterface

module mkRuleOrder(RuleOrder);
  Reg#(Bit#(8)) accumulator <- mkReg(0);
  Reg#(Bit#(8)) result <- mkReg(0);
  Reg#(Bit#(3)) taken <- mkReg(0);
  Reg#(Bool) collecting <- mkReg(True);
  Reg#(Bool) drained <- mkReg(False);

  rule fill (collecting);
    accumulator <= accumulator + zeroExtend(taken) + 1;
    taken <= taken + 1;
    if (taken == 3) collecting <= False;
  endrule

  // TODO: let this rule fire once, after fill has stopped.
  rule drain (collecting);
    result <= accumulator;
    accumulator <= 0;
    drained <= True;
  endrule

  method Bit#(8) total = accumulator;
  method Bit#(8) emitted = result;
  method Bool filling = collecting;
endmodule

(* synthesize *)
module mkTop(Empty);
  RuleOrder unit <- mkRuleOrder;
  Reg#(Bit#(4)) cycle <- mkReg(0);

  rule watch;
    $display("cycle = %0d, total = %0d, emitted = %0d, filling = %0d",
             cycle, unit.total, unit.emitted, unit.filling);
    cycle <= cycle + 1;
  endrule

  rule stop (cycle == 7);
    $finish(0);
  endrule
endmodule

endpackage
