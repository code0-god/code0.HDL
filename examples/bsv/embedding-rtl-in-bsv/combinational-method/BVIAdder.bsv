package BVIAdder;

interface AddIfc;
  method Bit#(8) add(Bit#(8) a, Bit#(8) b);
endinterface

import "BVI" ExternalAdder =
module mkExternalAdder(AddIfc);
  default_clock no_clock;
  default_reset no_reset;
  // Map BSV method arguments and result to combinational RTL ports.
  method SUM add(A, B);
  schedule (add) CF (add);
endmodule

(* synthesize *)
module mkTop(Empty);
  AddIfc adder <- mkExternalAdder;

  rule show;
    $display("sum = %0d", adder.add(8'd19, 8'd23));
    $finish(0);
  endrule
endmodule

endpackage
