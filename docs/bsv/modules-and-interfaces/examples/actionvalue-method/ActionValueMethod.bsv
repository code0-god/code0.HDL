package ActionValueMethod;

// An ActionValue method does both: it changes state and returns a value.
interface Ticket;
  method ActionValue#(Bit#(8)) take;
endinterface

module mkTicket(Ticket);
  Reg#(Bit#(8)) next <- mkReg(1);

  method ActionValue#(Bit#(8)) take;
    next <= next + 1;
    return next;
  endmethod
endmodule

(* synthesize *)
module mkTop(Empty);
  Ticket t <- mkTicket;
  Reg#(Bit#(4)) step <- mkReg(0);

  rule drive (step < 3);
    // Binding the result of an ActionValue method uses <-, the same operator
    // module instantiation uses.
    let issued <- t.take;
    $display("issued %0d", issued);
    step <= step + 1;
  endrule

  rule done (step == 3);
    $finish(0);
  endrule
endmodule

endpackage
