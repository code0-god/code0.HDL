package PortProtocol;

interface NamedCounter;
  // Rename generated ports without changing the BSV method.
  (* result = "COUNT", always_ready *)
  method Bit#(8) value;

  (* enable = "LOAD" *)
  method Action load(Bit#(8) next);
endinterface

(* synthesize *)
module mkNamedCounter(NamedCounter);
  Reg#(Bit#(8)) count <- mkReg(0);

  method Bit#(8) value = count;

  method Action load(Bit#(8) next);
    count <= next;
  endmethod
endmodule

(* synthesize *)
module mkTop(Empty);
  NamedCounter counter <- mkNamedCounter;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule loadValue (step == 0);
    counter.load(8'h3c);
    step <= 1;
  endrule

  rule showValue (step == 1);
    $display("named counter = %0d", counter.value);
    $finish(0);
  endrule
endmodule

endpackage
