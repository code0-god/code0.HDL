package RealLiterals;

(* synthesize *)
module mkTop(Empty);

  // Compile-time Real constants can fold to IEEE 64-bit encodings without synthesizing general floating-point storage or datapaths.
  Real decimalA  = 3.125;
  Real exponentA = 3125e-3;
  Real decimalB  = 0.005;
  Real exponentB = 5e-3;

  rule show;
    $display("3.125 == 3125e-3: %0d; bits = %h (expected 4009000000000000)",
             decimalA == exponentA, $realtobits(decimalA));
    $display("0.005 == 5e-3 after IEEE rounding: %0d; bits = %h (expected 3f747ae147ae147b)",
             decimalB == exponentB, $realtobits(decimalB));
    $finish(0);
  endrule

endmodule

endpackage
