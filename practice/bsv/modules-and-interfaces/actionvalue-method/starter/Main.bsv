package Main;

interface Ticket;
  method ActionValue#(Bit#(8)) take;
  method Bit#(8) nextValue;
endinterface

module mkTicket(Ticket);
  Reg#(Bit#(8)) next <- mkReg(1);

  method ActionValue#(Bit#(8)) take;
    next <= next + 1;
    return next + 1;
  endmethod

  method Bit#(8) nextValue = next;
endmodule

(* synthesize *)
module mkTop(Empty);
  Ticket ticket <- mkTicket;
  Reg#(Bit#(3)) steps <- mkReg(0);

  rule issue (steps < 3);
    let issued <- ticket.take;
    $display("issued = %0d", issued);
    steps <= steps + 1;
  endrule

  rule done (steps == 3);
    $finish(0);
  endrule
endmodule

endpackage
