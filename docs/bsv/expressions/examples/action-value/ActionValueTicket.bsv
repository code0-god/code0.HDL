package ActionValueTicket;

interface TicketDispenser;
  method ActionValue#(UInt#(8)) issue;
endinterface

module mkTicketDispenser(TicketDispenser);
  Reg#(UInt#(8)) next <- mkReg(40);

  method ActionValue#(UInt#(8)) issue;
    actionvalue
      next <= next + 1;
      // The returned value is read before the scheduled register update commits.
      return next;
    endactionvalue
  endmethod
endmodule

(* synthesize *)
module mkTop(Empty);
  TicketDispenser dispenser <- mkTicketDispenser;
  Reg#(UInt#(2)) issued <- mkReg(0);

  rule issueTwo (issued < 2);
    let ticket <- dispenser.issue;
    $display("ticket=%0d", ticket);
    issued <= issued + 1;
    if (issued == 1) $finish(0);
  endrule
endmodule

endpackage
