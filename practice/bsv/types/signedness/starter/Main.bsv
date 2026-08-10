package Main;

function Int#(8) asSignedByte(Bit#(4) value);
  return unpack(zeroExtend(value));
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%0d", asSignedByte(4'b1101));
    $finish(0);
  endrule
endmodule

endpackage
