package FirstRule;

(* synthesize *)
module mkTop(Empty);
  // A rule with no condition: it is ready in every clock cycle.
  rule greet;
    $display("Hello, BSV");
    $finish(0);
  endrule
endmodule

endpackage
