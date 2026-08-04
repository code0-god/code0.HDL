package Intro;

// A register holding a 4-bit value, starting at 0.
// Reg is an interface; mkReg is the module that provides one.
(* synthesize *)
module mkTop(Empty);

  Reg#(Bit#(4)) count <- mkReg(0);
  Reg#(Bool)    done  <- mkReg(False);

  // Rules fire when their condition holds. Nothing here says when
  // or in what order — the compiler schedules them.
  rule step (count < 5);
    count <= count + 1;
    $display("count = %0d", count);
  endrule

  // Two rules whose conditions overlap on no cycle: count reaches 5
  // exactly once, and only then does this one become ready.
  rule finish (count == 5 && !done);
    done <= True;
    $display("done at count = %0d", count);
    $finish(0);
  endrule

endmodule

endpackage
