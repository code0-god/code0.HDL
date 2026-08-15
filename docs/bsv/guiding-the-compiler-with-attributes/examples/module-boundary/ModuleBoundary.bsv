package ModuleBoundary;

interface Incrementer;
  method Action load(Bit#(8) value);
  method Bit#(8) result;
endinterface

// Preserve this module as a generated RTL boundary.
(* synthesize *)
module mkIncrementer(Incrementer);
  Reg#(Bit#(8)) valueReg <- mkReg(0);

  method Action load(Bit#(8) value);
    valueReg <= value + 1;
  endmethod

  method Bit#(8) result = valueReg;
endmodule

(* synthesize *)
module mkTop(Empty);
  Incrementer incrementer <- mkIncrementer;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule loadValue (step == 0);
    incrementer.load(8'h2a);
    step <= 1;
  endrule

  rule showResult (step == 1);
    $display("incremented = %0d", incrementer.result);
    $finish(0);
  endrule
endmodule

endpackage
