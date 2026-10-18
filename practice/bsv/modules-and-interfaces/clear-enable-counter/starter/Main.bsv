package Main;

interface ClearEnableCounter;
  method Action step(Bool clear, Bool enable);
  method Bit#(4) value;
endinterface

module mkClearEnableCounter(ClearEnableCounter);
  Reg#(Bit#(4)) q <- mkReg(0);

  method Action step(Bool clear, Bool enable);
    // TODO: clear takes priority and returns q to 0; otherwise enable advances
    // q by one, wrapping from 15 to 0; otherwise q holds.
  endmethod

  method Bit#(4) value;
    // TODO: report the current state.
    return ?;
  endmethod
endmodule

(* synthesize *)
module mkTop(Empty);
  ClearEnableCounter counter <- mkClearEnableCounter;
  Reg#(Bit#(4)) cycle <- mkReg(0);

  rule drive (cycle < 10);
    Bool clear  = cycle == 0 || cycle == 6;
    Bool enable = (cycle >= 1 && cycle <= 4) || cycle >= 6;
    $display("cycle = %0d, value = %0d", cycle, counter.value);
    counter.step(clear, enable);
    cycle <= cycle + 1;
  endrule

  rule stop (cycle == 10);
    $finish(0);
  endrule
endmodule

endpackage
