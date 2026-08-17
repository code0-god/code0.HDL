package Main;

function Bit#(8) lowNibbleOf(Bit#(8) value);
  Bit#(8) mask = '1;
  return value & mask;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("lowNibbleOf(a5) = %h (expected 05)", lowNibbleOf(8'ha5));
    $display("lowNibbleOf(f0) = %h (expected 00)", lowNibbleOf(8'hf0));
    $display("lowNibbleOf(3c) = %h (expected 0c)", lowNibbleOf(8'h3c));
    $finish(0);
  endrule
endmodule

endpackage
