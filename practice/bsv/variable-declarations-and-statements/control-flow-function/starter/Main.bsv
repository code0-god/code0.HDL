package Main;

function UInt#(4) countOnes(Bit#(8) value);
  UInt#(4) count = 0;
  // TODO: test all eight bits with a statically bounded for loop and
  // accumulate one for every bit that is set.
  return count;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("ones in b5 = %0d", countOnes(8'b10110101));
    $display("ones in ff = %0d", countOnes(8'hff));
    $display("ones in 00 = %0d", countOnes(8'h00));
    $finish(0);
  endrule
endmodule

endpackage
