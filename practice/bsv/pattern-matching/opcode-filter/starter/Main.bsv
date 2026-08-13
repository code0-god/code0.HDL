package Main;

function Bit#(4) decodeSmall(Bit#(8) instruction);
  case (instruction) matches
    8'b1010_???? &&& (instruction[3:0] <= 10): return instruction[3:0];
    default: return 0;
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("payload 9  = %0d", decodeSmall(8'ha9));
    $display("payload 10 = %0d", decodeSmall(8'haa));
    $display("other      = %0d", decodeSmall(8'h39));
    $finish(0);
  endrule
endmodule

endpackage
