package PracticeDut;

import Main::*;

interface PracticeDut;
  method Bit#(2) idleCode;
  method Bit#(2) startCode;
  method Bit#(2) stopCode;
  method Bit#(2) decodedLabel(Bit#(2) bits);
  method Bit#(2) roundTrip(Bit#(2) bits);
endinterface

// decodedLabel reports the decoded label through a fixed witness encoding, so a
// wrong decode is visible even when pack is also wrong: 0 is Idle, 1 is Start,
// and 2 is Stop.
function Bit#(2) labelWitness(Command value);
  case (value)
    Idle:  return 2'd0;
    Start: return 2'd1;
    Stop:  return 2'd2;
  endcase
endfunction

(* synthesize *)
module mkPracticeDut(PracticeDut);
  method Bit#(2) idleCode = Main::commandCode(Idle);
  method Bit#(2) startCode = Main::commandCode(Start);
  method Bit#(2) stopCode = Main::commandCode(Stop);
  method Bit#(2) decodedLabel(Bit#(2) bits) = labelWitness(Main::codeCommand(bits));
  method Bit#(2) roundTrip(Bit#(2) bits) = Main::commandCode(Main::codeCommand(bits));
endmodule

endpackage
