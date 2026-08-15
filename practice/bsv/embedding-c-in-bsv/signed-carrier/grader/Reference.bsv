package Main;

interface SignedAdapter;
  method Bit#(32) encode(Int#(32) value);
endinterface

function Bit#(32) signedCarrier(Int#(32) value);
  return pack(value);
endfunction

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
