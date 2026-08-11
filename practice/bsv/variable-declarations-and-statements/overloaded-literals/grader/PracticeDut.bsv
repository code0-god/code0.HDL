package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(10) basisPoints0;
  method Bit#(10) basisPoints1;
  method Bit#(10) basisPoints37;
  method Bit#(10) basisPoints99;
  method Bit#(10) basisPoints100;
  method Bool acceptsNeg1;
  method Bool accepts0;
  method Bool accepts73;
  method Bool accepts100;
  method Bool accepts101;
  method Bool accepts1023;
endinterface

(* synthesize *)
module mkPracticeDut(PracticeDut);
  Percent p0 = 0;
  Percent p1 = 1;
  Percent p37 = 37;
  Percent p99 = 99;
  Percent p100 = 100;
  Percent probe = unpack(10'd0);

  method Bit#(10) basisPoints0 = pack(p0.basisPoints);
  method Bit#(10) basisPoints1 = pack(p1.basisPoints);
  method Bit#(10) basisPoints37 = pack(p37.basisPoints);
  method Bit#(10) basisPoints99 = pack(p99.basisPoints);
  method Bit#(10) basisPoints100 = pack(p100.basisPoints);
  method Bool acceptsNeg1 = inLiteralRange(probe, -1);
  method Bool accepts0 = inLiteralRange(probe, 0);
  method Bool accepts73 = inLiteralRange(probe, 73);
  method Bool accepts100 = inLiteralRange(probe, 100);
  method Bool accepts101 = inLiteralRange(probe, 101);
  method Bool accepts1023 = inLiteralRange(probe, 1023);
endmodule

endpackage
