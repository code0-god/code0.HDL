package ClockedRegister;

interface RegisterIfc;
  method Action write(Bit#(8) value);
  method Bit#(8) read;
endinterface

import "BVI" ExternalRegister =
module mkExternalRegister(RegisterIfc);
  // Bind the imported sequential logic to the wrapper clock and reset.
  default_clock clk(CLK);
  default_reset rst(RST_N);
  method write(D_IN) enable(EN);
  method Q_OUT read;
  schedule (read) CF (read);
  schedule (read) SB (write);
  schedule (write) C (write);
endmodule

(* synthesize *)
module mkTop(Empty);
  RegisterIfc imported <- mkExternalRegister;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule writeValue (step == 0);
    imported.write(8'h5a);
    step <= 1;
  endrule

  rule showValue (step == 1);
    $display("stored = %h", imported.read);
    $finish(0);
  endrule
endmodule

endpackage
