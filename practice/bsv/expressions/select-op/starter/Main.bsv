package Main;

function Bit#(4) selectOp(Bit#(2) sel, Bit#(4) a, Bit#(4) b);
  // TODO: sel 0 is AND, 1 is OR, 2 is XOR, and 3 is NOR of a and b.
  return ?;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Bit#(4) a = 4'b1100;
    Bit#(4) b = 4'b1010;
    $display("sel = 0: %b", selectOp(0, a, b));
    $display("sel = 1: %b", selectOp(1, a, b));
    $display("sel = 2: %b", selectOp(2, a, b));
    $display("sel = 3: %b", selectOp(3, a, b));
    $display("sel = 3, zero operands: %b", selectOp(3, 4'b0000, 4'b0000));
    $finish(0);
  endrule
endmodule

endpackage
