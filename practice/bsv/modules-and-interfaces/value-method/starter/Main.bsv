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

  method Bit#(8) value = count + 1;
endmodule

(* synthesize *)
module mkTop(Empty);
  Counter counter <- mkCounter;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule load (step == 0);
    counter.set(8'h2a);
    step <= 1;
  endrule

  rule show (step == 1);
    $display("value = %0d", counter.value);
    $finish(0);
  endrule
endmodule

endpackage
