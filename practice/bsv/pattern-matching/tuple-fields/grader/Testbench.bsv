package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(5)) upper <- mkReg(0);
  Reg#(Bit#(4)) lower <- mkReg(0);

  rule check;
    if (dut.joinFields(truncate(upper), lower) != { truncate(upper), lower }) begin
      $display("tuple field order failed");
      $finish(1);
    end
    if (lower == 15) begin
      lower <= 0;
      if (upper == 15) begin
        $display("PRACTICE_PASS");
        $finish(0);
      end
      upper <= upper + 1;
    end
    else begin
      lower <= lower + 1;
    end
  endrule
endmodule

endpackage
