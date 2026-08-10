package Main;

interface Counter;
  method Action set(Bit#(8) nextValue);
  method Bit#(8) value;
endinterface

module mkCounter(Counter);
  Reg#(Bit#(8)) count <- mkReg(0);

  method Action set(Bit#(8) nextValue);
    count <= nextValue;
  endmethod

  method Bit#(8) value = count;
endmodule

endpackage
