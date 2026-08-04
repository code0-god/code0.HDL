package Top;

import Stack::*;
import Vector::*;

(* synthesize *)
module mkTop(Empty);

  // Instantiation binds a module to an interface with <-.
  // The element type is inferred from how the stack is used.
  StackIfc#(Bit#(8)) s <- mkStack;

  Reg#(Bit#(8)) step <- mkReg(0);

  rule fill (step < 3);
    s.push(step + 10);
    step <= step + 1;
    $display("pushed %0d", step + 10);
  endrule

  rule drain (step == 3 && s.notEmpty);
    $display("top = %0d", s.top);
    s.pop;
  endrule

  rule done (step == 3 && !s.notEmpty);
    $display("empty");
    $finish(0);
  endrule

endmodule

endpackage
