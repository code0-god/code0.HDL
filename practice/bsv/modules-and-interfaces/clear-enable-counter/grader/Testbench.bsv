package Testbench;

import Main::*;

// Scripted stimulus, one entry per cycle:
//   0      clear with enable, 1 clear alone          -> stays 0
//   2..19  enable for 18 cycles                      -> 15 wraps to 0, ends at 2
//   20..23 neither                                   -> holds 2
//   24, 25 step not called                           -> holds 2
//   26..28 repeated clears, one of them with enable  -> 0
//   29, 30 enable                                    -> restarts 1, 2
//   31     step not called                           -> holds 2
//   32     enable, 33 neither                        -> 3, holds 3
function Bool callAt(Bit#(6) cycle) = !(cycle == 24 || cycle == 25 || cycle == 31);
function Bool clearAt(Bit#(6) cycle) = cycle <= 1 || (cycle >= 26 && cycle <= 28);
function Bool enableAt(Bit#(6) cycle) =
  cycle == 0 || (cycle >= 2 && cycle <= 19) || cycle == 27 || cycle == 29 ||
  cycle == 30 || cycle == 32;

(* synthesize *)
module mkTestbench(Empty);
  ClearEnableCounter counter <- mkClearEnableCounter;
  Reg#(Bit#(6)) cycle <- mkReg(0);
  Reg#(Bit#(4)) expected <- mkReg(0);

  rule check (cycle < 34);
    if (counter.value != expected) begin
      $display("cycle %0d: expected value %0d, got %0d", cycle, expected, counter.value);
      $finish(1);
    end
    Bool clear = clearAt(cycle);
    Bool enable = enableAt(cycle);
    if (callAt(cycle)) begin
      counter.step(clear, enable);
      expected <= clear ? 0 : (enable ? expected + 1 : expected);
    end
    cycle <= cycle + 1;
  endrule

  rule finishRun (cycle == 34);
    if (counter.value != expected) begin
      $display("cycle %0d: expected value %0d, got %0d", cycle, expected, counter.value);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
