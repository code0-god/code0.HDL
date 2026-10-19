package RulePriority;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(8)) selected <- mkReg(0);
  Reg#(Bool) pending <- mkReg(True);
  Reg#(Bool) safetyRequested <- mkReg(True);

  // Resolve the write conflict in favor of the safety rule.
  (* descending_urgency = "chooseSafety, chooseNormal" *)
  rule chooseSafety (pending && safetyRequested);
    selected <= 8'ha5;
    pending <= False;
  endrule

  rule chooseNormal (pending);
    selected <= 8'h11;
    pending <= False;
  endrule

  rule showSelection (!pending);
    $display("selected = %h", selected);
    $finish(0);
  endrule
endmodule

endpackage
