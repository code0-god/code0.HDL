package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(5)) value <- mkReg(0);
  Reg#(Bool) checkOther <- mkReg(False);

  rule checkMatching (!checkOther);
    Bit#(8) matching = { 4'ha, value[3:0] };
    Bit#(4) expected = value < 10 ? truncate(value) : 0;
    if (dut.decodeSmall(matching) != expected) begin
      $display("matching prefix range failed");
      $finish(1);
    end
    checkOther <= True;
  endrule

  rule checkOtherPrefix (checkOther);
    if (dut.decodeSmall({ 4'h3, value[3:0] }) != 0) begin
      $display("other prefix was accepted");
      $finish(1);
    end
    if (value == 15) begin
      $display("PRACTICE_PASS");
      $finish(0);
    end
    value <= value + 1;
    checkOther <= False;
  endrule
endmodule

endpackage
