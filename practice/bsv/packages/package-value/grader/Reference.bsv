package Main;

export Tally(..), mkTally;

interface Tally;
  method Action increment;
  method Bit#(8) value;
endinterface

module mkTally(Tally);
  Reg#(Bit#(8)) count <- mkReg(0);

  method Action increment;
    count <= count + 1;
  endmethod

  method Bit#(8) value = count;
endmodule

endpackage
