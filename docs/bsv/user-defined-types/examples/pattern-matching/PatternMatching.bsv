package PatternMatching;

typedef union tagged {
  Bit#(8) Immediate;
  Bit#(3) Register;
} Operand deriving (Bits, Eq, FShow);

// The pattern introduces .value and .number; each is visible only in its
// own arm.
function Bit#(8) resolve(Operand op);
  case (op) matches
    tagged Immediate .value  : return value;
    tagged Register  .number : return zeroExtend(number);
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);

  rule show;
    $display("Immediate 200 -> %0d", resolve(tagged Immediate 8'd200));
    $display("Register  7   -> %0d", resolve(tagged Register 3'd7));
    $finish(0);
  endrule

endmodule

endpackage
