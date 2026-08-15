package Main;

interface ImportedReg;
  method Action write(Bit#(8) value);
  method Bit#(8) read;
endinterface

interface InitializedRegister;
  method Action write(Bit#(8) value);
  method Bit#(8) read;
endinterface

// TODO: provide initial value 8'h2a to the immutable wrapper.
Bit#(8) importedInitialValue = 0;

(* synthesize *)
module mkTop(Empty);
  InitializedRegister imported <- mkInitializedRegister;

  rule show;
    $display("initial = %h", imported.read);
    $finish(0);
  endrule
endmodule

module mkInitializedRegister(InitializedRegister);
  ImportedReg imported <- mkImportedReg(importedInitialValue);

  method Action write(Bit#(8) value);
    imported.write(value);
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
