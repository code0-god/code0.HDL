package Main;

interface ClearEnableCounter;
  method Action step(Bool clear, Bool enable);
  method Bit#(4) value;
endinterface

module mkClearEnableCounter(ClearEnableCounter);
  Reg#(Bit#(4)) q <- mkReg(0);

  method Action step(Bool clear, Bool enable);
    if (clear) q <= 0;
    else if (enable) q <= q + 1;
  endmethod

  method Bit#(4) value = q;
endmodule

endpackage
