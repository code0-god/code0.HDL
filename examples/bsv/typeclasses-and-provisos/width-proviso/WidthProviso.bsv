package WidthProviso;

function Bit#(m) appendTag(Bit#(n) value, Bit#(4) tag)
  provisos (Add#(n, 4, m));
  return { value, tag };
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Bit#(7) result = appendTag(3'b101, 4'ha);
    $display("tagged = %h", result);
    $finish(0);
  endrule
endmodule

endpackage
