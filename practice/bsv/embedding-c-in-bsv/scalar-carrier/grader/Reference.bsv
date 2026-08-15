package Main;

interface ScalarAdapter;
  method Bit#(8) encode(Bit#(32) value);
endinterface

function Bit#(8) scalarCarrier(Bit#(32) value);
  return truncate(value);
endfunction

module mkScalarAdapter(ScalarAdapter);
  method Bit#(8) encode(Bit#(32) value) = foreignEchoByte(scalarCarrier(value));
endmodule

`ifdef PRACTICE_REAL_BDPI
import "BDPI" practice_echo_byte =
function Bit#(8) foreignEchoByte(Bit#(8) value);
`else
function Bit#(8) foreignEchoByte(Bit#(8) value);
  return value;
endfunction
`endif

endpackage
