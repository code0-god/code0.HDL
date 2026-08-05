package Narrowing;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // 5'b10101 is five bits wide and the declared type holds four. Nothing
    // here is ambiguous at run time, because there is no run time: bsc
    // rejects the program before a circuit exists.
    Bit#(4) narrow = 5'b10101;
    $display("%b", narrow);
    $finish(0);
  endrule

endmodule

endpackage
