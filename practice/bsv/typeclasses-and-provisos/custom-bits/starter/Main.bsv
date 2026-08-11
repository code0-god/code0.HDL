package Main;

typedef enum { Idle, Start, Stop } Command deriving (Eq, FShow);

instance Bits#(Command, 2);
  function Bit#(2) pack(Command value);
    case (value)
      Idle:  return 2'b01;
      Start: return 2'b10;
      Stop:  return 2'b11;
    endcase
  endfunction

  function Command unpack(Bit#(2) bits);
    case (bits)
      2'b00:   return Idle;
      2'b01:   return Start;
      default: return Stop;
    endcase
  endfunction
endinstance

function Bit#(2) commandCode(Command value);
  return pack(value);
endfunction

function Command codeCommand(Bit#(2) bits);
  return unpack(bits);
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%b", commandCode(Stop));
    $display("", fshow(codeCommand(2'b01)));
    $finish(0);
  endrule
endmodule

endpackage
