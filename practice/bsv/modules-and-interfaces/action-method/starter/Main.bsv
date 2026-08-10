package Main;

interface Counter;
  method Action bump;
  method Bit#(8) value;
endinterface

module mkCounter(Counter);
  Reg#(Bit#(8)) count <- mkReg(0);

  method Action bump;
    // TODO: advance count by one state.
    count <= ?;
  endmethod

  method Bit#(8) value = count;
endmodule

(* synthesize *)
module mkTop(Empty);
  Counter counter <- mkCounter;
  Reg#(Bit#(3)) steps <- mkReg(0);

  rule drive (steps < 3);
    counter.bump;
    steps <= steps + 1;
  endrule

  rule show (steps == 3);
    $display("value = %0d", counter.value);
    $finish(0);
  endrule
endmodule

endpackage
