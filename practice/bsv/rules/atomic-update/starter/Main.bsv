package Main;

interface AtomicPair;
  method Action load(Bit#(4) newLeft, Bit#(4) newRight);
  method Action start;
  method Bit#(4) left;
  method Bit#(4) right;
endinterface

module mkAtomicUpdate(AtomicPair);
  Reg#(Bit#(4)) leftReg <- mkReg(1);
  Reg#(Bit#(4)) rightReg <- mkReg(9);
  Reg#(Bool) started <- mkReg(False);

  rule update (started);
    // TODO: swap both registers using values read at rule entry.
    leftReg <= leftReg;
    rightReg <= rightReg;
    started <= False;
  endrule

  method Action load(Bit#(4) newLeft, Bit#(4) newRight) if (!started);
    leftReg <= newLeft;
    rightReg <= newRight;
  endmethod

  method Action start if (!started);
    started <= True;
  endmethod

  method Bit#(4) left = leftReg;
  method Bit#(4) right = rightReg;
endmodule

(* synthesize *)
module mkTop(Empty);
  AtomicPair pair <- mkAtomicUpdate;
  Reg#(Bit#(3)) cycles <- mkReg(0);

  rule beginUpdate (cycles == 0);
    pair.start;
  endrule

  rule advance (cycles < 3);
    cycles <= cycles + 1;
  endrule

  rule show (cycles == 3);
    $display("left = %0d, right = %0d", pair.left, pair.right);
    $finish(0);
  endrule
endmodule

endpackage
