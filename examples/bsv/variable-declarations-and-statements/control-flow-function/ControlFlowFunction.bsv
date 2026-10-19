package ControlFlowFunction;

function UInt#(4) countOnes(Bit#(8) value);
  UInt#(4) count = 0;
  // The Integer loop variable and constant bound let elaboration
  // unfold all eight tests.
  for (Integer i = 0; i < 8; i = i + 1) begin
    if (value[i] == 1) begin
      // Variable assignment accumulates a combinational result; it
      // does not create state.
      count = count + 1;
    end
  end
  return count;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("ones in b5 = %0d", countOnes(8'b10110101));
    $finish(0);
  endrule
endmodule

endpackage
