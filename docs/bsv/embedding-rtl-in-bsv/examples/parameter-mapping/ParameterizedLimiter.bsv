package ParameterizedLimiter;

interface LimiterIfc;
  method Bit#(8) clamp(Bit#(8) value);
endinterface

import "BVI" ExternalLimiter =
module mkExternalLimiter#(Integer limit)(LimiterIfc);
  // Forward a compile-time BSV argument to the RTL parameter.
  parameter LIMIT = limit;
  default_clock no_clock;
  default_reset no_reset;
  method OUT clamp(IN);
  schedule (clamp) CF (clamp);
endmodule

(* synthesize *)
module mkTop(Empty);
  LimiterIfc limiter <- mkExternalLimiter(100);

  rule show;
    $display("clamped = %0d", limiter.clamp(8'd140));
    $finish(0);
  endrule
endmodule

endpackage
