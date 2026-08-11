package Main;

interface IntroCounter;
  method Bit#(4) value;
  method Bool counting;
endinterface

module mkIntroCounter(IntroCounter);
  Reg#(Bit#(4)) count <- mkReg(0);

  rule step (count < 5);
    count <= count + 1;
  endrule

  method Bit#(4) value = count;
  method Bool counting = count < 5;
endmodule

endpackage
