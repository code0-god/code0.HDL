package RuleExpression;

function Rules incrementRules(Reg#(UInt#(4)) count);
  // The function constructs a reusable Rules value during elaboration.
  return rules
    rule increment (count < 3);
      count <= count + 1;
    endrule
  endrules;
endfunction

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(4)) count <- mkReg(0);

  // addRules installs the returned rule in this module.
  addRules(incrementRules(count));

  rule finish (count == 3);
    $display("count=%0d", count);
    $finish(0);
  endrule
endmodule

endpackage
