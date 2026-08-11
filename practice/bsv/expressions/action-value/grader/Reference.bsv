package Main;

function ActionValue#(UInt#(8)) issueTicket(Reg#(UInt#(8)) next);
  return actionvalue
    next <= next + 1;
    return next;
  endactionvalue;
endfunction

endpackage
