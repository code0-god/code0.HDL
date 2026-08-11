package Main;

function Bit#(8) encodeFrame(Bool ready, Bit#(3) code, Bit#(3) count);
  Bit#(7) body = { pack(ready), code, count };
  return { body, ^body };
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Bit#(8) frame = encodeFrame(True, 3'b101, 3'b011);
    $display("frame=%02h (expected d7)", frame);
    $finish(0);
  endrule
endmodule

endpackage
