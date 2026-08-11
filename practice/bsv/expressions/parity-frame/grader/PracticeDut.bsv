package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(8) allZero;
  method Bit#(8) readyOnly;
  method Bit#(8) codeOne;
  method Bit#(8) sample;
  method Bit#(8) fieldsWithoutReady;
  method Bit#(8) allFields;
  method Bit#(8) alternating;
  method Bit#(8) mixed;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(8) allZero = encodeFrame(False, 3'b000, 3'b000);
  method Bit#(8) readyOnly = encodeFrame(True, 3'b000, 3'b000);
  method Bit#(8) codeOne = encodeFrame(False, 3'b001, 3'b000);
  method Bit#(8) sample = encodeFrame(True, 3'b101, 3'b011);
  method Bit#(8) fieldsWithoutReady = encodeFrame(False, 3'b111, 3'b111);
  method Bit#(8) allFields = encodeFrame(True, 3'b111, 3'b111);
  method Bit#(8) alternating = encodeFrame(True, 3'b010, 3'b101);
  method Bit#(8) mixed = encodeFrame(False, 3'b100, 3'b011);
endmodule

endpackage
