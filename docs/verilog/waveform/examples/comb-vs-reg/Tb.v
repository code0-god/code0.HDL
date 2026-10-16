`timescale 1ns / 1ps

module tb;
  reg  clock = 0;
  reg  a = 0, b = 0;
  wire y_comb, y_reg;

  and_paths dut (.clock(clock), .a(a), .b(b), .y_comb(y_comb), .y_reg(y_reg));

  // One time unit is now 1 ns, so the period is 10 ns.
  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    #12   a = 1;
    #6    b = 1;
    // A pulse shorter than a clock period, between two rising edges.
    #10.5 b = 0;
    #1    b = 1;
    #20   a = 0;
    #10;
    $display("DONE t=%0.1f ns y_comb=%b y_reg=%b", $realtime, y_comb, y_reg);
    $finish;
  end
endmodule
