package Main;

function UInt#(4) countOnes(Bit#(8) value);
  UInt#(4) count = 0;
  for (Integer i = 0; i < 8; i = i + 1) begin
    if (value[i] == 1) count = count + 1;
  end
  return count;
endfunction

(* synthesize *)
module mkTop(Empty);
  rule show;
    $display("ones in b5 = %0d", countOnes(8'b10110101));
    $display("ones in ff = %0d", countOnes(8'hff));
    $display("ones in 00 = %0d", countOnes(8'h00));
    $finish(0);
  endrule
endmodule

endpackage
