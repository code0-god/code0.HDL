package Main;

interface WidthAdapter;
  method Bit#(8) width5(Bit#(5) value);
  method Bit#(8) width17(Bit#(17) value);
  method Bit#(8) width31(Bit#(31) value);
endinterface

function Bit#(8) vectorWidth(Bit#(n) value);
  // TODO: return the type-level width as an eight-bit value.
  return 0;
endfunction

(* synthesize *)
module mkTop(Empty);
  WidthAdapter adapter <- mkWidthAdapter;

  rule show;
    $display("width = %0d", adapter.width17(17'h12345));
    $finish(0);
  endrule
endmodule

module mkWidthAdapter(WidthAdapter);
  method Bit#(8) width5(Bit#(5) value) = foreignWidth(vectorWidth(value));
  method Bit#(8) width17(Bit#(17) value) = foreignWidth(vectorWidth(value));
  method Bit#(8) width31(Bit#(31) value) = foreignWidth(vectorWidth(value));
endmodule

`ifdef PRACTICE_REAL_BDPI
import "BDPI" practice_width =
function Bit#(8) foreignWidth(Bit#(8) width);
`else
function Bit#(8) foreignWidth(Bit#(8) width);
  return width;
endfunction
`endif

endpackage
