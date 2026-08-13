package FilteredCase;

function Bit#(4) decodeSmall(Bit#(8) instruction);
  // The literal wildcard matches every instruction with a 1010 prefix.
  case (instruction) matches
    // The filter runs only after the literal pattern succeeds.
    8'b1010_???? &&& (instruction[3:0] < 10): return instruction[3:0];
    default: return 0;
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("small=%0d large=%0d other=%0d",
             decodeSmall(8'ha7), decodeSmall(8'hac), decodeSmall(8'h37));
    $finish(0);
  endrule
endmodule

endpackage
