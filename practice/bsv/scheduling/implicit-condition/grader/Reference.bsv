package Main;

interface BoundedCounter;
  method Action bump;
  method Bit#(3) value;
endinterface

module mkBoundedCounter(BoundedCounter);
  Reg#(Bit#(3)) count <- mkReg(0);

  method Action bump() if (count < 3);
    count <= count + 1;
  endmethod

  method Bit#(3) value = count;
endmodule

endpackage
