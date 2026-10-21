package Main;

typedef struct {
  UInt#(10) basisPoints;
} Percent deriving (Bits, Eq);

instance Literal#(Percent);
  function Percent fromInteger(Integer value);
    // TODO: scale whole percent by 10 (tenths of a percentage point).
    return Percent { basisPoints: fromInteger(value) };
  endfunction

  function Bool inLiteralRange(Percent target, Integer value);
    // TODO: accept only percentages from 0 through 100.
    return value >= 0 && value <= 1023;
  endfunction
endinstance

(* synthesize *)
module mkTop(Empty);
  rule show;
    Percent sample = 37;
    $display("37%% = %0d basis points", sample.basisPoints);
    $finish(0);
  endrule
endmodule

endpackage
