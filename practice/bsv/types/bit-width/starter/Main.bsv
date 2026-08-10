package Main;

function Bit#(8) zeroExtendNibble(Bit#(4) value);
  // TODO: place four zero bits above value, then join both fields.
  Bit#(4) upper = ?;
  Bit#(4) lower = ?;
  return { upper, lower };
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%h", zeroExtendNibble(4'hf));
    $finish(0);
  endrule
endmodule

endpackage
