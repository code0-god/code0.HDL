package Main;

export Gate(..), mkGate;

interface Gate;
  method Action admit;
  method Bit#(8) admitted;
endinterface

Bit#(8) capacity = 4;

module mkGate(Gate);
  Reg#(Bit#(8)) seated <- mkReg(0);

  method Action admit if (seated < 6);
    seated <= seated + 1;
  endmethod

  method Bit#(8) admitted = seated;
endmodule

(* synthesize *)
module mkTop(Empty);
  Gate gate <- mkGate;
  Reg#(Bit#(4)) cycles <- mkReg(0);

  rule drive (cycles < 8);
    gate.admit;
  endrule

  rule advance (cycles < 8);
    cycles <= cycles + 1;
  endrule

  rule show (cycles == 8);
    $display("admitted = %0d", gate.admitted);
    $finish(0);
  endrule
endmodule

endpackage
