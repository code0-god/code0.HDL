package RegisterSelection;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(16)) word <- mkReg(16'hABCD);
  Reg#(Bool) updated <- mkReg(False);

  rule updateLowerByte (!updated);
    // A slice write preserves bits outside the selected range.
    word[7:0] <= 8'h34;
    // The update is still one write to the complete register at the
    // clock edge.
    updated <= True;
  endrule

  rule show (updated);
    $display("word = %h", word);
    $finish(0);
  endrule
endmodule

endpackage
