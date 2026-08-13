package Testbench;

import Main::*;
import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule checkFirst (step == 0);
    Request request = Request { channel: 0, payload: 8'h00 };
    if (dut.payloadOrZero(tagged Data request) != 8'h00) begin
      $display("zero data payload failed");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkSecond (step == 1);
    Request request = Request { channel: 3, payload: 8'ha5 };
    if (dut.payloadOrZero(tagged Data request) != 8'ha5) begin
      $display("data payload extraction failed");
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkFlush (step == 2);
    if (dut.payloadOrZero(tagged Flush) != 8'h00) begin
      $display("flush fallback failed");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
