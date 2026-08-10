package Main;

interface BoundedCounter;
  method Action bump;
  method Bit#(3) value;
endinterface

module mkBoundedCounter(BoundedCounter);
  Reg#(Bit#(3)) count <- mkReg(0);

  method Action bump();
    count <= count + 1;
  endmethod

  method Bit#(3) value = count;
endmodule

(* synthesize *)
module mkTop(Empty);
  BoundedCounter counter <- mkBoundedCounter;
  Reg#(Bit#(3)) cycles <- mkReg(0);

  rule drive (cycles < 5);
    counter.bump;
  endrule

  rule advance (cycles < 5);
    cycles <= cycles + 1;
  endrule

  rule show (cycles == 5);
    $display("count = %0d", counter.value);
    $finish(0);
  endrule
endmodule

endpackage
