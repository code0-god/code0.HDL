package OverloadedLiterals;

typedef struct {
  UInt#(10) basisPoints;
} Percent deriving (Bits, Eq);

instance Literal#(Percent);
  function Percent fromInteger(Integer value);
    // The representation stores ten basis points for each whole
    // percentage.
    return Percent { basisPoints: fromInteger(value * 10) };
  endfunction

  // The semantic range is narrower than every value the ten-bit
  // field can represent.
  function Bool inLiteralRange(Percent target, Integer value);
    return value >= 0 && value <= 100;
  endfunction
endinstance

(* synthesize *)
module mkTop(Empty);
  rule show;
    // The declared Percent type selects this Literal instance for an
    // unsized integer literal.
    Percent utilization = 37;
    Percent full = 100;
    Percent probe = unpack(10'd0);
    $display("37%% = %0d basis points", utilization.basisPoints);
    $display("100%% = %0d basis points", full.basisPoints);
    $display("100 valid = %0d", inLiteralRange(probe, 100));
    $display("101 valid = %0d", inLiteralRange(probe, 101));
    $finish(0);
  endrule
endmodule

endpackage
