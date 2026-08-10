package Main;

function Bit#(8) valueOrZero(Maybe#(Bit#(8)) value);
  // TODO: match Valid and Invalid, returning the payload or zero.
  return 8'h00;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("valid   = %0d", valueOrZero(tagged Valid 8'ha5));
    $display("invalid = %0d", valueOrZero(tagged Invalid));
    $finish(0);
  endrule
endmodule

endpackage
