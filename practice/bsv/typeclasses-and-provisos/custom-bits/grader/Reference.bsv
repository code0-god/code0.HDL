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
      2'b10:   return Start;
      2'b11:   return Stop;
      default: return Idle;
    endcase
  endfunction
endinstance

function Bit#(2) commandCode(Command value);
  return pack(value);
endfunction

function Command codeCommand(Bit#(2) bits);
  return unpack(bits);
endfunction

endpackage
