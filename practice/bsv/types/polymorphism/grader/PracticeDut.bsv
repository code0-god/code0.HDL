package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(1) bitsOfBool(Bool value);
  method Bit#(3) bitsOfUInt3(UInt#(3) value);
  method Bit#(4) bitsOfBit4(Bit#(4) value);
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(1) bitsOfBool(Bool value) = Main::bitsOf(value);
  method Bit#(3) bitsOfUInt3(UInt#(3) value) = Main::bitsOf(value);
  method Bit#(4) bitsOfBit4(Bit#(4) value) = Main::bitsOf(value);
endmodule

endpackage
