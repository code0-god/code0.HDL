package Testbench;

import Main::*;

(* synthesize *)
module mkTestbench(Empty);
  Ticket ticket <- mkTicket;
  Reg#(Bit#(3)) step <- mkReg(0);

  rule takeFirst (step == 0);
    let issued <- ticket.take;
    if (issued != 8'h01) begin
      $display("first issued value failed");
      $finish(1);
    end
    step <= 1;
  endrule

  rule checkFirstUpdate (step == 1);
    if (ticket.nextValue != 8'h02) begin
      $display("first state update failed");
      $finish(1);
    end
    step <= 2;
  endrule

  rule takeSecond (step == 2);
    let issued <- ticket.take;
    if (issued != 8'h02) begin
      $display("second issued value failed");
      $finish(1);
    end
    step <= 3;
  endrule

  rule checkSecondUpdate (step == 3);
    if (ticket.nextValue != 8'h03) begin
      $display("second state update failed");
      $finish(1);
    end
    step <= 4;
  endrule

  rule takeThird (step == 4);
    let issued <- ticket.take;
    if (issued != 8'h03) begin
      $display("third issued value failed");
      $finish(1);
    end
    step <= 5;
  endrule

  rule checkThirdUpdate (step == 5);
    if (ticket.nextValue != 8'h04) begin
      $display("third state update failed");
      $finish(1);
    end
    $display("PRACTICE_PASS");
    $finish(0);
  endrule
endmodule

endpackage
