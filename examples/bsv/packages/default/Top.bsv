package Top;

// Brings every exported name of Tally into scope. The ::* is required.
import Tally::*;

(* synthesize *)
module mkTop(Empty);

  TallyIfc c <- mkTally;

  rule drive;
    c.increment;
    $display("value = %0d", c.value);
  endrule

  rule stop (c.value == 5);
    $display("stopped at %0d", c.value);
    $finish(0);
  endrule

endmodule

endpackage
