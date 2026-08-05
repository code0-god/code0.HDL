package KeywordAsIdentifier;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // rule is a keyword, so it cannot also name a variable.
    Bit#(4) rule = 4'b1010;
    $display("%b", rule);
    $finish(0);
  endrule

endmodule

endpackage
