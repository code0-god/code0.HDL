package Bad;

(* synthesize *)
module mkTop(Empty);
  Reg#(Bit#(4)) count <- mkReg(0);

  rule step;
    count <= count + ;
  endrule
endmodule

endpackage
