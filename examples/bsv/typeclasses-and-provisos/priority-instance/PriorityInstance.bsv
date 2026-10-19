package PriorityInstance;

typedef enum { Reset, Read, Refresh, Write } RequestKind
  deriving (Bits, Eq, FShow);

// Priority groups one overloaded operation. Every instance must
// implement priorityOf for its own type.
typeclass Priority#(type value_type);
  function Bit#(2) priorityOf(value_type value);
endtypeclass

// Two concrete instances give the same operation name different
// type-specific behavior.
instance Priority#(Bool);
  function Bit#(2) priorityOf(Bool value);
    return value ? 2'd3 : 2'd0;
  endfunction
endinstance

instance Priority#(RequestKind);
  function Bit#(2) priorityOf(RequestKind value);
    case (value)
      Refresh: return 2'd0;
      Read:    return 2'd1;
      Write:   return 2'd2;
      Reset:   return 2'd3;
    endcase
  endfunction
endinstance

// One polymorphic body uses whichever Priority instance its argument
// type selects.
function Bit#(2) requestPriority(value_type value)
  provisos (Priority#(value_type));
  return priorityOf(value);
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("Write priority = %0d", requestPriority(Write));
    $display("True priority  = %0d", requestPriority(True));
    $finish(0);
  endrule
endmodule

endpackage
