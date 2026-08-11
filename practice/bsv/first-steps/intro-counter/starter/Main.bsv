package Main;

interface IntroCounter;
  method Bit#(4) value;
  method Bool counting;
endinterface

module mkIntroCounter(IntroCounter);
  Reg#(Bit#(4)) count <- mkReg(0);

  rule step (count < 5);
    // TODO: move the counter one step forward on every cycle it fires.
    count <= count;
  endrule

  method Bit#(4) value = count;
  method Bool counting = count < 5;
endmodule

(* synthesize *)
module mkTop(Empty);
  IntroCounter counter <- mkIntroCounter;
  Reg#(Bit#(4)) cycle <- mkReg(0);

  rule watch;
    $display("cycle = %0d, value = %0d, counting = %0d",
             cycle, counter.value, counter.counting);
    cycle <= cycle + 1;
  endrule

  rule stop (cycle == 7);
    $finish(0);
  endrule
endmodule

endpackage
