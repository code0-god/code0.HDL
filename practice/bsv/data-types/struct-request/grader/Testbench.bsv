package Testbench;

import PracticeDut::*;

(* synthesize *)
module mkTestbench(Empty);
  PracticeDut dut <- mkPracticeDut;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule checkZero (step == 0);
    let actual = dut.lastAddr(8'h00, 4'd0, False);
    if (actual != 8'h00) begin
      $display("zero request: expected 00, got %h", actual);
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkLengthOnly (step == 1);
    let actual = dut.lastAddr(8'h00, 4'd9, False);
    if (actual != 8'h09) begin
      $display("length only: expected 09, got %h", actual);
      $finish(1);
    end
    step <= 2;
  endrule

  rule checkAddrOnly (step == 2);
    let actual = dut.lastAddr(8'ha5, 4'd0, True);
    if (actual != 8'ha5) begin
      $display("addr only: expected a5, got %h", actual);
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkMixed (step == 3);
    let actual = dut.lastAddr(8'h40, 4'd3, True);
    if (actual != 8'h43) begin
      $display("mixed request: expected 43, got %h", actual);
      $finish(1);
    end
    step <= 4;
  endrule

  rule checkWriteSet (step == 4);
    let actual = dut.lastAddr(8'h71, 4'd5, True);
    if (actual != 8'h76) begin
      $display("write request: expected 76, got %h", actual);
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkWriteClear (step == 5);
    let actual = dut.lastAddr(8'h71, 4'd5, False);
    if (actual != 8'h76) begin
      $display("read request: expected 76, got %h", actual);
      $finish(1);
    end
    step <= 6;
  endrule

  rule checkWrap (step == 6);
    let actual = dut.lastAddr(8'hff, 4'd1, False);
    if (actual != 8'h00) begin
      $display("wrapping request: expected 00, got %h", actual);
      $finish(1);
    end
    step <= 7;
  endrule

  rule checkMaxLength (step == 7);
    let actual = dut.lastAddr(8'hf0, 4'd15, True);
    if (actual != 8'hff) begin
      $display("maximum length: expected ff, got %h", actual);
      $finish(1);
    end
    step <= 8;
  endrule

  rule checkWrittenFields (step == 8);
    let addr = dut.requestAddr(8'h5c, 4'd6, True);
    let length = dut.requestLength(8'h5c, 4'd6, True);
    let write = dut.requestWrite(8'h5c, 4'd6, True);
    if (addr != 8'h5c || length != 4'd6 || write != True) begin
      $display("write request fields: %h %h %0d", addr, length, write);
      $finish(1);
    end
    step <= 9;
  endrule

  rule checkReadFields (step == 9);
    let addr = dut.requestAddr(8'h0e, 4'd0, False);
    let length = dut.requestLength(8'h0e, 4'd0, False);
    let write = dut.requestWrite(8'h0e, 4'd0, False);
    if (addr != 8'h0e || length != 4'd0 || write != False) begin
      $display("read request fields: %h %h %0d", addr, length, write);
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
