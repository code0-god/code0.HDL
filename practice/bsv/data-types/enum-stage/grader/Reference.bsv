package Main;

typedef enum {
  Fetch   = 1,
  Decode  = 2,
  Execute = 6,
  Retire  = 7
} Stage deriving (Bits, Eq);

function Stage nextStage(Stage current, Bool stall);
  Stage advanced = Fetch;
  case (current)
    Fetch:   advanced = Decode;
    Decode:  advanced = Execute;
    Execute: advanced = Retire;
    Retire:  advanced = Fetch;
  endcase
  return stall ? current : advanced;
endfunction

endpackage
