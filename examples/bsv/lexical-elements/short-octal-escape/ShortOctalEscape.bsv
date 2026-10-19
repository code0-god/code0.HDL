package ShortOctalEscape;

(* synthesize *)
module mkTop(Empty);

  rule show;
    $display("%s", "\10");
    $finish(0);
  endrule

endmodule

endpackage
