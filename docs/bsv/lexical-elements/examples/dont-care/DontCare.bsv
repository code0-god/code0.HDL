package DontCare;

// The default branch is unreachable: code is two bits and every value is
// covered above it. ? tells the compiler no particular value is required.
function Bit#(4) decode(Bit#(2) code);
  case (code)
    2'd0: return 4'h3;
    2'd1: return 4'h7;
    2'd2: return 4'hB;
    2'd3: return 4'hF;
    default: return ?;
  endcase
endfunction

(* synthesize *)
module mkTop(Empty);

  rule show;
    $display("decode(0) = %h", decode(2'd0));
    $display("decode(3) = %h", decode(2'd3));
    $finish(0);
  endrule

endmodule

endpackage
