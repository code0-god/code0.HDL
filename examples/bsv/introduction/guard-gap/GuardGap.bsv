package GuardGap;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(4)) count <- mkReg(0);
  Reg#(Bool) done <- mkReg(False);
  Reg#(Bit#(4)) cycle <- mkReg(0);

  // The worker stops before the finish guard can become ready.
  rule step (count < 3);
    count <= count + 1;
  endrule

  rule finish (count == 5 && !done);
    done <= True;
    $finish(0);
  endrule

  // This independent watchdog keeps the broken handoff finite.
  rule tick (cycle < 8);
    cycle <= cycle + 1;
  endrule

  rule watchdog (cycle == 8);
    $display("GUARD_GAP: count=%0d", count);
    $finish(0);
  endrule
endmodule

endpackage
