package Main;

function Bit#(m) appendTag(Bit#(n) value) provisos (Add#(n, 4, m));
  // TODO: place value first and append the four-bit suffix 4'hd.
  Bit#(m) taggedValue = ?;
  return taggedValue;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%h", appendTag(4'ha));
    $finish(0);
  endrule
endmodule

endpackage
