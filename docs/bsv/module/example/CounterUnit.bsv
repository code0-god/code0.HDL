package CounterUnit;

// Interface declares what the module exposes to callers.
interface CounterUnit;
  method Bit#(8) value();
endinterface

// Module implementation
(* synthesize *)
module mkCounter(CounterUnit);
  Reg#(Bit#(8)) count <- mkReg(0);   // 8-bit register, initialised to 0

  rule inc;
    count <= count + 1;              // fires every cycle, no guard needed
  endrule

  method Bit#(8) value() = count;   // read method: returns count directly

endmodule

endpackage
