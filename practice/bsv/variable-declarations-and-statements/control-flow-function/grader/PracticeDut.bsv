package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(4) ones(Bit#(8) value);
  method Bit#(4) onesEmpty;
  method Bit#(4) onesFull;
  method Bit#(4) onesLowBit;
  method Bit#(4) onesHighBit;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(4) ones(Bit#(8) value) = pack(Main::countOnes(value));
  method Bit#(4) onesEmpty = pack(Main::countOnes(8'h00));
  method Bit#(4) onesFull = pack(Main::countOnes(8'hff));
  method Bit#(4) onesLowBit = pack(Main::countOnes(8'h01));
  method Bit#(4) onesHighBit = pack(Main::countOnes(8'h80));
endmodule

endpackage
