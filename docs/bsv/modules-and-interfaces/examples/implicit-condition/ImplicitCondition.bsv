package ImplicitCondition;

// The interface declares the method without its condition. The if clause
// belongs to the definition below.
interface Bounded;
  method Action push(Bit#(8) x);
  method Bit#(8) top;
  method Bool full;
endinterface

module mkBounded(Bounded);
  Reg#(Bit#(8)) stored <- mkReg(0);
  Reg#(Bit#(4)) depth  <- mkReg(0);

  // The if clause is an implicit condition. When it is false the method is
  // not ready, and every rule calling it is blocked.
  method Action push(Bit#(8) x) if (depth < 2);
    stored <= x;
    depth  <= depth + 1;
  endmethod

  method Bit#(8) top = stored;
  method Bool full = depth == 2;
endmodule

(* synthesize *)
module mkTop(Empty);
  Bounded b <- mkBounded;
  Reg#(Bit#(8)) sent <- mkReg(10);

  // No condition here mentions depth. The rule stops firing because push
  // stops being ready.
  rule fill;
    b.push(sent);
    $display("pushed %0d, top now %0d", sent, b.top);
    sent <= sent + 1;
  endrule

  rule report (b.full);
    $display("full, top = %0d", b.top);
    $finish(0);
  endrule
endmodule

endpackage
