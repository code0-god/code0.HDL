package Testbench;

import Vector::*;
import PracticeDut::*;

// An independent oracle: the library counts matching elements of a vector, so
// the expected result never reuses the submitted loop.
function Bit#(4) expectedOnes(Bit#(8) value);
  Vector#(8, Bit#(1)) bits = unpack(value);
  return pack(countElem(1'b1, bits));
endfunction

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(9)) probe <- mkReg(0);

  rule sweep (probe < 256);
    Bit#(8) value = truncate(probe);
    if (dut.ones(value) != expectedOnes(value)) begin
      $display("wrong set-bit count for vector %b", value);
      $finish(1);
    end
    probe <= probe + 1;
  endrule

  rule checkBoundaries (probe == 256);
    if (dut.onesEmpty != 0) begin
      $display("an empty vector must count zero set bits");
      $finish(1);
    end
    if (dut.onesFull != 8) begin
      $display("a full vector must count every one of its eight bits");
      $finish(1);
    end
    if (dut.onesLowBit != 1 || dut.onesHighBit != 1) begin
      $display("the loop must reach both the lowest and the highest bit");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
