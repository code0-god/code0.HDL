package Stack;

import Vector::*;

export StackIfc(..), mkStack;

// An interface is a type: a named collection of methods.
// The parameter makes it work for any element type that can be
// stored in hardware.
interface StackIfc#(type element_type);
  method Action push(element_type x);
  method ActionValue#(element_type) pop;
  method element_type top;
  method Bool notEmpty;
endinterface

// A module is parameterised the same way. Provisos state what the
// compiler must know about the type for this body to be legal —
// here, that the element can be represented as bits.
module mkStack(StackIfc#(element_type))
  provisos (Bits#(element_type, element_width));

  Reg#(Vector#(4, element_type)) items <- mkRegU;
  Reg#(Bit#(3))                  depth <- mkReg(0);

  // An implicit condition. Callers cannot push a full stack; the
  // compiler makes any rule that tries wait instead.
  method Action push(element_type x) if (depth < 4);
    items <= shiftInAt0(items, x);
    depth <= depth + 1;
  endmethod

  // An ActionValue method does both: it changes state and returns a value.
  // Shifting toward index 0 is what makes the next element the new top;
  // decrementing depth alone would leave top returning the same value.
  method ActionValue#(element_type) pop if (depth > 0);
    items <= shiftInAtN(items, ?);
    depth <= depth - 1;
    return items[0];
  endmethod

  method element_type top if (depth > 0) = items[0];

  method Bool notEmpty = depth > 0;
endmodule

endpackage
