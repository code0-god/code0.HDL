package Main;

interface FreeRunningCounter;
  (* always_enabled *)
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

endpackage
