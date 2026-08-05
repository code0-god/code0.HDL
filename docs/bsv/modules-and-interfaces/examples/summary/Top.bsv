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
    // <- binds what an ActionValue method returns, the same arrow that
    // instantiates a module. A plain = would not compile here.
    let v <- s.pop;
    $display("popped %0d, top was %0d", v, s.top);
  endrule

  rule done (step == 3 && !s.notEmpty);
    $display("empty");
    $finish(0);
  endrule

endmodule

endpackage
