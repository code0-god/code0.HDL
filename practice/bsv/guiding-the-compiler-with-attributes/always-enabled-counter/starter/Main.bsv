package Main;

interface FreeRunningCounter;
  // TODO: declare tick as always enabled.
  method Action tick(Bit#(8) delta);
  method Bit#(8) count;
endinterface

module mkFreeRunningCounter(FreeRunningCounter);
  Reg#(Bit#(8)) countReg <- mkReg(0);

  method Action tick(Bit#(8) delta);
    countReg <= countReg + delta;
  endmethod

  method Bit#(8) count = countReg;
endmodule

(* synthesize *)
module mkTop(Empty);
  FreeRunningCounter counter <- mkFreeRunningCounter;
  Reg#(Bit#(3)) cycle <- mkReg(0);

  rule drive;
    counter.tick(1);
  endrule

  rule advance (cycle < 3);
    cycle <= cycle + 1;
  endrule

  rule show (cycle == 3);
    $display("count = %0d", counter.count);
    $finish(0);
  endrule
endmodule

endpackage
