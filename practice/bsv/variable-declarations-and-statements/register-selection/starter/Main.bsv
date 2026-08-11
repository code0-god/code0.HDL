package Main;

interface BytePatcher;
  method Action load(Bit#(16) value);
  method Action patchLow(Bit#(8) replacement);
  method Bit#(16) word;
endinterface

module mkBytePatcher(BytePatcher);
  Reg#(Bit#(16)) wordReg <- mkReg(0);

  method Action load(Bit#(16) value);
    wordReg <= value;
  endmethod

  method Action patchLow(Bit#(8) replacement);
    wordReg <= zeroExtend(replacement);
  endmethod

  method Bit#(16) word = wordReg;
endmodule

(* synthesize *)
module mkTop(Empty);
  BytePatcher patcher <- mkBytePatcher;
  Reg#(Bit#(2)) step <- mkReg(0);

  rule loadWord (step == 0);
    patcher.load(16'habcd);
    step <= 1;
  endrule

  rule patchWord (step == 1);
    patcher.patchLow(8'h34);
    step <= 2;
  endrule

  rule show (step == 2);
    $display("word = %h", patcher.word);
    $finish(0);
  endrule
endmodule

endpackage
