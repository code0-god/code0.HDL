package RealLiterals;

(* synthesize *)
module mkTop(Empty);

  // A Real is not synthesizable. $realtobits gives its IEEE 64-bit encoding.
  Real value    = 3.125;
  Real exponent = 5e-3;

  rule show;
    $display("3.125 as bits = %h", $realtobits(value));
    $display("5e-3  as bits = %h", $realtobits(exponent));
    $finish(0);
  endrule

endmodule

endpackage
