package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  FreeRunningCounter dut <- mkFreeRunningCounter;
  Reg#(Bit#(3)) cycle <- mkReg(0);

  rule drive;
    let delta =
      case (cycle)
        0: 1;
        1: 3;
        default: 5;
      endcase;
    dut.tick(delta);
  endrule

  rule advance (cycle < 3);
    cycle <= cycle + 1;
  endrule

  rule check (cycle == 3);
    if (dut.count != 9) begin
      $display("always-enabled method did not run every cycle");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
