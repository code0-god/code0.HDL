package ValueMethod;

// An interface declares what a module offers. A value method reads state and
// returns a result without changing anything.
interface Counter;
  method Bit#(8) value;
endinterface

module mkCounter(Counter);
  Reg#(Bit#(8)) count <- mkReg(42);

  method Bit#(8) value = count;
endmodule

(* synthesize *)
module mkTop(Empty);
  // The module is instantiated with <-, and the result is its interface.
  Counter c <- mkCounter;

  rule show;
    $display("value = %0d", c.value);
    $finish(0);
  endrule
endmodule

endpackage
