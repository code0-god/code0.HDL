package Main;

typedef struct {
  Bool valid;
  Bit#(8) payload;
} Decoded deriving (Bits, Eq);

function Decoded decodeCommand(Bit#(3) code);
  case (code)
    3'd0: return Decoded { valid: True, payload: 8'h11 };
    3'd1: return Decoded { valid: True, payload: 8'h22 };
    3'd2: return Decoded { valid: True, payload: 8'h44 };
    3'd3: return Decoded { valid: True, payload: 8'h88 };
    default: return Decoded { valid: False, payload: ? };
  endcase
endfunction

endpackage
