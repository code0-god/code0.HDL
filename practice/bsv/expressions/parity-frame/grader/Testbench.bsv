package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;

  rule check;
    if (dut.allZero != 8'h00) begin
      $display("all-zero frame failed");
      $finish(1);
    end
    if (dut.readyOnly != 8'h81) begin
      $display("ready-only parity failed");
      $finish(1);
    end
    if (dut.codeOne != 8'h11) begin
      $display("code field parity failed");
      $finish(1);
    end
    if (dut.sample != 8'hd7) begin
      $display("sample frame failed");
      $finish(1);
    end
    if (dut.fieldsWithoutReady != 8'h7e) begin
      $display("body with even parity failed");
      $finish(1);
    end
    if (dut.allFields != 8'hff) begin
      $display("all-fields frame failed");
      $finish(1);
    end
    if (dut.alternating != 8'haa) begin
      $display("alternating frame failed");
      $finish(1);
    end
    if (dut.mixed != 8'h47) begin
      $display("mixed frame failed");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
