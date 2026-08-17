package Main;

export Meter(..), mkMeter;

interface Meter;
  method Action charge(Bit#(8) amount);
  method Bit#(8) total;
  method Bit#(8) remaining;
  method Bool full;
endinterface

// TODO: define the private budget the meter may never exceed.
Bit#(8) budget = ?;

module mkMeter(Meter);
  Reg#(Bit#(8)) spent <- mkReg(0);

  method Action charge(Bit#(8) amount) if (spent < budget);
    spent <= spent + amount;
  endmethod

  method Bit#(8) total = spent;
  method Bit#(8) remaining = budget - spent;
  method Bool full = spent == budget;
endmodule

(* synthesize *)
module mkTop(Empty);
  Meter meter <- mkMeter;
  Reg#(Bit#(4)) cycles <- mkReg(0);

  rule drive (cycles < 8);
    meter.charge(3);
  endrule

  rule advance (cycles < 8);
    cycles <= cycles + 1;
  endrule

  rule show (cycles == 8);
    $display("total = %0d remaining = %0d full = %0d", meter.total, meter.remaining, meter.full);
    $finish(0);
  endrule
endmodule

endpackage
