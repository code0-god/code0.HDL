package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  BufferedSink dut <- mkBufferedSink;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule fill (step == 0);
    dut.put(8'h5a);
    step <= 1;
  endrule

  rule drain (step == 1);
    let value <- dut.take;
    if (value != 8'h5a) begin
      $display("buffer changed the accepted value");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
