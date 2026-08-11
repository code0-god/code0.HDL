package Main;

typedef enum { Reset, Read, Refresh, Write } RequestKind
  deriving (Bits, Eq);

typeclass Priority#(type value_type);
  function Bit#(2) priorityOf(value_type value);
endtypeclass

instance Priority#(Bool);
  function Bit#(2) priorityOf(Bool value);
    return value ? 2'd3 : 2'd0;
  endfunction
endinstance

instance Priority#(RequestKind);
  function Bit#(2) priorityOf(RequestKind value);
    // TODO: return the semantic priority of every RequestKind.
    return 2'd0;
  endfunction
endinstance

function Bit#(2) requestPriority(value_type value)
  provisos (Priority#(value_type));
  return priorityOf(value);
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("%0d", requestPriority(Write));
    $finish(0);
  endrule
endmodule

endpackage
