package Main;

export Meter(..), mkMeter;

interface Meter;
  method Action charge(Bit#(8) amount);
  method Bit#(8) total;
  method Bit#(8) remaining;
  method Bool full;
endinterface

Bit#(8) budget = 12;

module mkMeter(Meter);
  Reg#(Bit#(8)) spent <- mkReg(0);

  method Action charge(Bit#(8) amount) if (spent < budget);
    spent <= spent + amount;
  endmethod

  method Bit#(8) total = spent;
  method Bit#(8) remaining = budget - spent;
  method Bool full = spent == budget;
endmodule

endpackage
