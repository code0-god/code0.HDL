package ScalarBridge;

// Link the BSV name to a differently named C symbol.
import "BDPI" c_add_bias =
function Bit#(32) addBias(Bit#(8) value, Bit#(32) bias);

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("sum = %0d", addBias(8'd37, 32'd5));
    $finish(0);
  endrule
endmodule

endpackage
