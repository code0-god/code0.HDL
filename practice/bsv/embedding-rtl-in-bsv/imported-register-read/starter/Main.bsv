package Main;

interface ImportedReg;
  method Action write(Bit#(8) value);
  method Bit#(8) read;
endinterface

interface RegisterReader;
  method Action load(Bit#(8) value);
  method Bit#(8) read;
endinterface

function Bit#(8) mapRead(Bit#(8) value);
  return 0;
endfunction

(* synthesize *)
module mkTop(Empty);
  RegisterReader reader <- mkRegisterReader;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule load (step == 0);
    reader.load(8'h6b);
    step <= 1;
  endrule

  rule show (step == 1);
    $display("stored = %h", reader.read);
    $finish(0);
  endrule
endmodule

module mkRegisterReader(RegisterReader);
  ImportedReg imported <- mkImportedReg(0);

  method Action load(Bit#(8) value);
    imported.write(value);
  endmethod

  method Bit#(8) read = mapRead(imported.read);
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
