package Main;

function Rules countToBound(Reg#(UInt#(4)) count, UInt#(4) bound);
  return rules
    // TODO: add a guarded rule that increments count up to bound.
  endrules;
endfunction

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(4)) count <- mkReg(0);
  Reg#(UInt#(4)) cycle <- mkReg(0);

  addRules(countToBound(count, 4));

  rule advance (cycle < 7);
    $display("cycle = %0d, count = %0d", cycle, count);
    cycle <= cycle + 1;
  endrule

  rule finishRun (cycle == 7);
    $finish(0);
  endrule
endmodule

endpackage
