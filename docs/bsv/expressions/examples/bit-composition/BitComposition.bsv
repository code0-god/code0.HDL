package BitComposition;

function Bit#(8) makeFrame(Bool ready, Bit#(3) code, Bit#(3) count);
  // Concatenation fixes the field positions in the frame.
  Bit#(7) body = { pack(ready), code, count };
  // Reduction XOR computes one parity bit from the seven body bits.
  return { body, ^body };
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Bit#(8) frame = makeFrame(True, 3'b101, 3'b011);
    $display("frame=%02h ready=%0d code=%0d count=%0d parity=%0d",
             frame, frame[7], frame[6:4], frame[3:1], frame[0]);
    $finish(0);
  endrule
endmodule

endpackage
