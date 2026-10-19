package AtomicUpdate;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(4)) left <- mkReg(1);
  Reg#(Bit#(4)) right <- mkReg(9);
  Reg#(Bool) swapped <- mkReg(False);

  rule swap (!swapped);
    // Both right-hand sides read the same rule-entry state before
    // either register changes.
    left <= right;
    right <= left;
    // The two writes commit together as one atomic state transition.
    swapped <= True;
  endrule

  rule show (swapped);
    $display("left = %0d, right = %0d", left, right);
    $finish(0);
  endrule
endmodule

endpackage
