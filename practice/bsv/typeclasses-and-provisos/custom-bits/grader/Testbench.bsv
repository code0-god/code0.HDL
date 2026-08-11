package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule checkPack (step == 0);
    if (dut.idleCode != 2'b01) begin
      $display("pack(Idle): expected 01, got %b", dut.idleCode);
      $finish(1);
    end
    if (dut.startCode != 2'b10) begin
      $display("pack(Start): expected 10, got %b", dut.startCode);
      $finish(1);
    end
    if (dut.stopCode != 2'b11) begin
      $display("pack(Stop): expected 11, got %b", dut.stopCode);
      $finish(1);
    end
    step <= 1;
  endrule

  // Every code decodes to one label: 01 is Idle, 10 is Start, 11 is Stop, and
  // the unused code 00 falls back to Idle. The witness reports 0 for Idle,
  // 1 for Start, and 2 for Stop.
  rule checkDecodeIdle (step == 1);
    let actual = dut.decodedLabel(2'b01);
    if (actual != 2'd0) begin
      $display("unpack(01): expected Idle, got label %0d", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkDecodeStart (step == 2);
    let actual = dut.decodedLabel(2'b10);
    if (actual != 2'd1) begin
      $display("unpack(10): expected Start, got label %0d", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkDecodeStop (step == 3);
    let actual = dut.decodedLabel(2'b11);
    if (actual != 2'd2) begin
      $display("unpack(11): expected Stop, got label %0d", actual);
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkDecodeUnused (step == 4);
    let actual = dut.decodedLabel(2'b00);
    if (actual != 2'd0) begin
      $display("unpack(00): expected Idle, got label %0d", actual);
      $finish(1);
    end
    step <= 5;
  endrule

  // pack after unpack returns the protocol code of every decoded label.
  rule checkRoundTripIdle (step == 5);
    let actual = dut.roundTrip(2'b01);
    if (actual != 2'b01) begin
      $display("pack(unpack(01)): expected 01, got %b", actual);
      $finish(1);
    end
    step <= 6;
  endrule

  rule checkRoundTripStart (step == 6);
    let actual = dut.roundTrip(2'b10);
    if (actual != 2'b10) begin
      $display("pack(unpack(10)): expected 10, got %b", actual);
      $finish(1);
    end
    step <= 7;
  endrule

  rule checkRoundTripStop (step == 7);
    let actual = dut.roundTrip(2'b11);
    if (actual != 2'b11) begin
      $display("pack(unpack(11)): expected 11, got %b", actual);
      $finish(1);
    end
    step <= 8;
  endrule

  rule checkRoundTripUnused (step == 8);
    let actual = dut.roundTrip(2'b00);
    if (actual != 2'b01) begin
      $display("pack(unpack(00)): expected 01, got %b", actual);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
