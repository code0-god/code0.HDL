package Main;

typedef enum {
  Fetch   = 1,
  Decode  = 2,
  Execute = 6,
  Retire  = 7
} Stage deriving (Bits, Eq);

function Stage nextStage(Stage current, Bool stall);
  // TODO: advance Fetch to Decode to Execute to Retire and wrap Retire back to
  // Fetch, but hold current when stall is True.
  Stage advanced = Fetch;
  return advanced;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("fetch   -> %0d", pack(nextStage(Fetch, False)));
    $display("retire  -> %0d", pack(nextStage(Retire, False)));
    $display("stalled -> %0d", pack(nextStage(Execute, True)));
    $finish(0);
  endrule
endmodule

endpackage
