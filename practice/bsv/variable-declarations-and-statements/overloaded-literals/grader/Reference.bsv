package Main;

typedef struct {
  UInt#(10) basisPoints;
} Percent deriving (Bits, Eq);

instance Literal#(Percent);
  function Percent fromInteger(Integer value);
    return Percent { basisPoints: fromInteger(value * 10) };
  endfunction

  function Bool inLiteralRange(Percent target, Integer value);
    return value >= 0 && value <= 100;
  endfunction
endinstance

endpackage
