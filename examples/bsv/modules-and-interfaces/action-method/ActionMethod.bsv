package ActionMethod;

// An Action method changes state and returns nothing.
interface Counter;
  method Action bump;
  method Bit#(8) value;
endinterface

module mkCounter(Counter);
  Reg#(Bit#(8)) count <- mkReg(0);

  method Action bump;
    count <= count + 1;
  endmethod

  method Bit#(8) value = count;
endmodule

(* synthesize *)
module mkTop(Empty);
  Counter c <- mkCounter;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule drive (step < 3);
    // The value method observes the state at the start of the rule, so this
    // prints the count before bump takes effect.
    $display("step %0d: value = %0d", step, c.value);
    c.bump;
    step <= step + 1;
  endrule

  rule done (step == 3);
    $display("final value = %0d", c.value);
    $finish(0);
  endrule
endmodule

endpackage
