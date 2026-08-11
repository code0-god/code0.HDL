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
    // TODO: report the remaining codes as invalid and leave the payload
    // undefined, because nothing may read it.
    default: return Decoded { valid: True, payload: 8'h00 };
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    let legal = decodeCommand(3'd2);
    let illegal = decodeCommand(3'd6);
    $display("code 2: valid=%b payload=%h (expected valid=1 payload=44)", legal.valid, legal.payload);
    $display("code 6: valid=%b (expected valid=0)", illegal.valid);
    $finish(0);
  endrule
endmodule

endpackage
