package CustomBits;

// This enum does not derive Bits because the wire protocol fixes
// different codes.
typedef enum { Idle, Start, Stop } Command deriving (Eq, FShow);

instance Bits#(Command, 2);
  // pack maps semantic values to the protocol encoding.
  function Bit#(2) pack(Command value);
    case (value)
      Idle:  return 2'b01;
      Start: return 2'b10;
      Stop:  return 2'b11;
    endcase
  endfunction

  // unpack defines the reverse mapping. The unused code becomes Idle.
  function Command unpack(Bit#(2) bits);
    case (bits)
      2'b10:  return Start;
      2'b11:  return Stop;
      default: return Idle;
    endcase
  endfunction
endinstance

(* synthesize *)
module mkTop(Empty);
  rule show;
    Command decoded = unpack(2'b10);
    $display("Stop code = %b", pack(Stop));
    $display("10 means  = ", fshow(decoded));
    $finish(0);
  endrule
endmodule

endpackage
