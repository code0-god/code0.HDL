package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  Meter meter <- mkMeter;
  Reg#(Bit#(4)) cycles <- mkReg(0);
  Reg#(Bit#(8)) accepted <- mkReg(0);

  rule drive (cycles < 8);
    meter.charge(3);
    accepted <= accepted + 1;
  endrule

  rule advance (cycles < 8);
    cycles <= cycles + 1;
  endrule

  rule checkRising (cycles < 4);
    if (meter.total != zeroExtend(cycles) * 3) begin
      $display("meter did not accumulate up to its private budget");
      $finish(1);
    end
    if (meter.full) begin
      $display("meter reported full before reaching its private budget");
      $finish(1);
    end
    if (meter.remaining != 8'd12 - zeroExtend(cycles) * 3) begin
      $display("remaining did not track the private budget");
      $finish(1);
    end
  endrule

  rule checkHeld (cycles > 4 && cycles < 8);
    if (meter.total != 8'd12) begin
      $display("meter charged past its private budget");
      $finish(1);
    end
    if (accepted != 8'd4) begin
      $display("caller ran after the meter reached its private budget");
      $finish(1);
    end
    if (!meter.full) begin
      $display("meter did not report full at its private budget");
      $finish(1);
    end
    if (meter.remaining != 8'd0) begin
      $display("remaining did not reach zero at the private budget");
      $finish(1);
    end
  endrule

  rule checkFinal (cycles == 8);
    if (meter.total != 8'd12 || accepted != 8'd4 || !meter.full || meter.remaining != 8'd0) begin
      $display("meter did not settle at its private budget");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
