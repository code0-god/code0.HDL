package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule checkFalse (step == 0);
    Bool falseValue = False;
    let actual = dut.bitsOfBool(falseValue);
    if (actual != 1'b0) begin
      $display("Bool False: expected 0, got %b", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkTrue (step == 1);
    Bool trueValue = True;
    let actual = dut.bitsOfBool(trueValue);
    if (actual != 1'b1) begin
      $display("Bool True: expected 1, got %b", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkUInt (step == 2);
    UInt#(3) reading = 3'b101;
    let actual = dut.bitsOfUInt3(reading);
    if (actual != 3'b101) begin
      $display("UInt#(3) 101: expected 101, got %b", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkBit (step == 3);
    Bit#(4) nibble = 4'ha;
    let actual = dut.bitsOfBit4(nibble);
    if (actual != 4'ha) begin
      $display("Bit#(4) a: expected a, got %h", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
