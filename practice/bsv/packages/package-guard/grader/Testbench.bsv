package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  Gate gate <- mkGate;
  Reg#(Bit#(4)) cycles <- mkReg(0);
  Reg#(Bit#(8)) calls <- mkReg(0);

  rule drive (cycles < 8);
    gate.admit;
    calls <= calls + 1;
  endrule

  rule advance (cycles < 8);
    cycles <= cycles + 1;
  endrule

  rule checkRising (cycles < 4);
    if (gate.admitted != zeroExtend(cycles)) begin
      $display("gate did not admit up to its private capacity");
      $finish(1);
    end
  endrule

  rule checkHeld (cycles > 4 && cycles < 8);
    if (gate.admitted != 8'd4) begin
      $display("gate admitted past its private capacity");
      $finish(1);
    end
    if (calls != 8'd4) begin
      $display("caller ran after the gate reached its private capacity");
      $finish(1);
    end
  endrule

  rule checkFinal (cycles == 8);
    if (gate.admitted != 8'd4 || calls != 8'd4) begin
      $display("gate did not settle at its private capacity");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
