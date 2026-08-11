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
    wordReg[7:0] <= replacement;
  endmethod

  method Bit#(16) word = wordReg;
endmodule

endpackage
