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

  rule fill (collecting);
    accumulator <= accumulator + zeroExtend(taken) + 1;
    taken <= taken + 1;
    if (taken == 3) collecting <= False;
  endrule

  rule drain (!collecting);
    result <= accumulator;
    accumulator <= 0;
  endrule

  method Bit#(8) total = accumulator;
  method Bit#(8) emitted = result;
  method Bool filling = collecting;
endmodule

endpackage
