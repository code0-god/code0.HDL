package Main;

interface SignedAdapter;
  method Bit#(32) encode(Int#(32) value);
endinterface

function Bit#(32) signedCarrier(Int#(32) value);
  return 0;
endfunction

(* synthesize *)
module mkTop(Empty);
  SignedAdapter adapter <- mkSignedAdapter;

  rule show;
    $display("carrier = %h", adapter.encode(-7));
    $finish(0);
  endrule
endmodule

module mkSignedAdapter(SignedAdapter);
  method Bit#(32) encode(Int#(32) value) = foreignSignedBits(signedCarrier(value));
endmodule

`ifdef PRACTICE_REAL_BDPI
import "BDPI" practice_signed_bits =
function Bit#(32) foreignSignedBits(Bit#(32) value);
`else
function Bit#(32) foreignSignedBits(Bit#(32) value);
  return value;
endfunction
`endif

endpackage
