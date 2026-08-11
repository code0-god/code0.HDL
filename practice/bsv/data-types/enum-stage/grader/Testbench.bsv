package Testbench;

import PracticeDut::*;
import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule checkFetch (step == 0);
    let actual = dut.nextStage(Fetch, False);
    if (actual != Decode) begin
      $display("fetch advance: expected Decode, got %0d", pack(actual));
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkDecode (step == 1);
    let actual = dut.nextStage(Decode, False);
    if (actual != Execute) begin
      $display("decode advance: expected Execute, got %0d", pack(actual));
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkExecute (step == 2);
    let actual = dut.nextStage(Execute, False);
    if (actual != Retire) begin
      $display("execute advance: expected Retire, got %0d", pack(actual));
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkWrap (step == 3);
    let actual = dut.nextStage(Retire, False);
    if (actual != Fetch) begin
      $display("retire wrap: expected Fetch, got %0d", pack(actual));
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkStallFetch (step == 4);
    let actual = dut.nextStage(Fetch, True);
    if (actual != Fetch) begin
      $display("fetch stall: expected Fetch, got %0d", pack(actual));
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkStallDecode (step == 5);
    let actual = dut.nextStage(Decode, True);
    if (actual != Decode) begin
      $display("decode stall: expected Decode, got %0d", pack(actual));
      $finish(1);
    end
    step <= 6;
  endrule

  rule checkStallExecute (step == 6);
    let actual = dut.nextStage(Execute, True);
    if (actual != Execute) begin
      $display("execute stall: expected Execute, got %0d", pack(actual));
      $finish(1);
    end
    step <= 7;
  endrule

  rule checkStallRetire (step == 7);
    let actual = dut.nextStage(Retire, True);
    if (actual != Retire) begin
      $display("retire stall: expected Retire, got %0d", pack(actual));
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
