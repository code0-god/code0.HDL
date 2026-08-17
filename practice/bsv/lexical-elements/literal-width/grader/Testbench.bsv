package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(9)) index <- mkReg(0);

  rule checkEachInput (index < 9'd256);
    Bit#(8) inputValue = truncate(index);
    Bit#(8) expected = inputValue & 8'h0f;
    let actual = dut.lowNibbleOf(inputValue);

    if (actual != expected) begin
      $display("input %0d: expected %h, got %h", inputValue, expected, actual);
      $finish(1);
    end
    else if (index == 9'd255) begin
      $display("PRACTICE_PASS");
      $finish(0);
    end
    else begin
      index <= index + 1;
    end
  endrule
endmodule

endpackage
