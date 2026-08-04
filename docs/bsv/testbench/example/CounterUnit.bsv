package CounterUnit;

interface CounterUnit;
  method Bit#(8) value();
endinterface

(* synthesize *)
module mkCounter(CounterUnit);
  Reg#(Bit#(8)) count <- mkReg(0);

  rule inc;
    count <= count + 1;
  endrule

  method Bit#(8) value() = count;

endmodule

endpackage
