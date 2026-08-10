package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) appendTag4(Bit#(4) value);
  method Bit#(6) appendTag2(Bit#(2) value);
  method Bit#(5) appendTag1(Bit#(1) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) appendTag4(Bit#(4) value) = Main::appendTag(value);
  method Bit#(6) appendTag2(Bit#(2) value) = Main::appendTag(value);
  method Bit#(5) appendTag1(Bit#(1) value) = Main::appendTag(value);
endmodule

endpackage
