package PackedSigned;

// Int#(32) keeps signed intent while BDPI carries packed bits.
import "BDPI" c_signed_greater =
function Bool signedGreater(Int#(32) left, Int#(32) right);

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("negative greater = %0d", pack(signedGreater(-1, 1)));
    $display("positive greater = %0d", pack(signedGreater(7, -3)));
    $finish(0);
  endrule
endmodule

endpackage
