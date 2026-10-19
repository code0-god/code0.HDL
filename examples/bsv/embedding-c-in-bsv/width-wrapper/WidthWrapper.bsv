package WidthWrapper;

import "BDPI" c_mask_to_width =
function Bit#(32) maskToWidthRaw(Bit#(32) value, Bit#(8) width);

// Keep the C boundary concrete and recover polymorphism in BSV.
function Bit#(n) maskToWidth(Bit#(32) value)
  provisos (Add#(n, spare, 32));
  return truncate(maskToWidthRaw(value, fromInteger(valueOf(n))));
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    Bit#(5) five = maskToWidth(32'h3f);
    Bit#(12) twelve = maskToWidth(32'habcd);
    $display("five bits = %0h", five);
    $display("twelve bits = %0h", twelve);
    $finish(0);
  endrule
endmodule

endpackage
