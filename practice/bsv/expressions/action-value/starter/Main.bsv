package Main;

function ActionValue#(UInt#(8)) issueTicket(Reg#(UInt#(8)) next);
  return actionvalue
    next <= next + 1;
    return next + 1;
  endactionvalue;
endfunction

(* synthesize *)
module mkTop(Empty);
  Reg#(UInt#(8)) next <- mkReg(40);
  Reg#(UInt#(3)) issued <- mkReg(0);

  rule issueTwo (issued < 2);
    let ticket <- issueTicket(next);
    $display("ticket = %0d", ticket);
    issued <= issued + 1;
  endrule

  rule finishRun (issued == 2);
    $finish(0);
  endrule
endmodule

endpackage
