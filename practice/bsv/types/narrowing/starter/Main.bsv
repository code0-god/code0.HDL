package Main;

function Bit#(4) lowNibble(Bit#(8) value);
  return value;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%h", lowNibble(8'ha5));
    $finish(0);
  endrule
endmodule

endpackage
