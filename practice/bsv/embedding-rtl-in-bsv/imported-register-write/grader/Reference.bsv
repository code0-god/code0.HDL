package Main;

interface ImportedReg;
  method Action write(Bit#(8) value);
  method Bit#(8) read;
endinterface

interface RegisterWriter;
  method Action load(Bit#(8) value);
  method Bit#(8) read;
endinterface

function Bit#(8) mapWrite(Bit#(8) value);
  return value;
endfunction

module mkRegisterWriter(RegisterWriter);
  ImportedReg imported <- mkImportedReg(0);

  method Action load(Bit#(8) value);
    imported.write(mapWrite(value));
  endmethod

  method Bit#(8) read = imported.read;
endmodule

import "BVI" RegN =
module mkImportedReg#(Bit#(8) initialValue)(ImportedReg);
  parameter width = 8;
  parameter init = initialValue;
  default_clock clk(CLK);
  default_reset rst(RST);
  method write(D_IN) enable(EN);
  method Q_OUT read;
  schedule (read) CF (read);
  schedule (read) SB (write);
  schedule (write) C (write);
endmodule

endpackage
