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

  // TODO: report the private count through this public method.
  method Bit#(8) value = ?;
endmodule

(* synthesize *)
module mkTop(Empty);
  Tally tally <- mkTally;
  Reg#(Bit#(3)) steps <- mkReg(0);

  rule drive (steps < 3);
    tally.increment;
    steps <= steps + 1;
  endrule

  rule show (steps == 3);
    $display("value = %0d", tally.value);
    $finish(0);
  endrule
endmodule

endpackage
