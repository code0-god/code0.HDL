package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  BoundedCounter counter <- mkBoundedCounter;
  Reg#(Bit#(3)) cycles <- mkReg(0);
  Reg#(Bit#(3)) calls <- mkReg(0);

  rule drive (cycles < 5);
    counter.bump;
    calls <= calls + 1;
  endrule

  rule advance (cycles < 5);
    cycles <= cycles + 1;
  endrule

  rule checkProgress (cycles < 4);
    if (counter.value != cycles) begin
      $display("counter did not advance to the bound");
      $finish(1);
    end
  endrule

  rule checkBlocked (cycles == 4);
    if (counter.value != 3 || calls != 3) begin
      $display("caller ran after the counter reached its bound");
      $finish(1);
    end
  endrule

  rule checkFinal (cycles == 5);
    if (counter.value != 3 || calls != 3) begin
      $display("counter did not remain at its bound");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
