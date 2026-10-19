// The package name must match the file name: Tally.bsv holds package Tally.
package Tally;

// Only what is exported can be seen from outside. Without an export
// clause everything defined here is visible.
export TallyIfc(..), mkTally;

interface TallyIfc;
  method Action increment;
  method Bit#(8) value;
endinterface

// Not exported: visible inside this package only.
Bit#(8) limit = 5;

module mkTally(TallyIfc);
  Reg#(Bit#(8)) count <- mkReg(0);

  method Action increment if (count < limit);
    count <= count + 1;
  endmethod

  method Bit#(8) value = count;
endmodule

endpackage
