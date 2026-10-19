package RuleConflict;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(2)) phase <- mkReg(0);
  Reg#(Bit#(4)) value <- mkReg(0);

  // Both rules are enabled together and both write the same state.
  // The compiler must choose one and report the conflict.
  rule chooseOne (phase == 0);
    value <= 1;
    phase <= 1;
    $display("chooseOne fired");
  endrule

  rule chooseTwo (phase == 0);
    value <= 2;
    phase <= 1;
    $display("chooseTwo fired");
  endrule

  // Correct behavior cannot depend on which rule wins this arbitrary
  // priority choice.
  rule show (phase == 1);
    $display("value = %0d", value);
    $finish(0);
  endrule
endmodule

endpackage
