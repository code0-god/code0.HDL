package Counter;

(* synthesize *)
module mkTop(Empty);

  Reg#(Bit#(2)) count <- mkReg(0);
  Reg#(Bit#(4)) ticks <- mkReg(0);

  rule tick (ticks < 8);
    count <= count + 1;
    ticks <= ticks + 1;
    $display("count = %0d", count);
  endrule

  rule done (ticks == 8);
    $finish(0);
  endrule

endmodule

endpackage
