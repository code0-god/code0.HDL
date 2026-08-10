package Main;

interface Ticket;
  method ActionValue#(Bit#(8)) take;
  method Bit#(8) nextValue;
endinterface

module mkTicket(Ticket);
  Reg#(Bit#(8)) next <- mkReg(1);

  method ActionValue#(Bit#(8)) take;
    next <= next + 1;
    return next;
  endmethod

  method Bit#(8) nextValue = next;
endmodule

endpackage
