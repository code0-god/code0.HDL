// din reappears on dout two rising edges later; reset clears both stages.
module delay2 (
  input      clock,
  input      reset,
  input      din,
  output reg dout
);
  reg stage1;

  always @(posedge clock) begin
    if (reset) begin
      stage1 <= 1'b0;
      dout   <= 1'b0;
    end else begin
      stage1 <= din;
      dout   <= stage1;
    end
  end
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        din = 0;
  wire       dout;
  reg [9:0]  pattern = 10'b1001_1010_00;
  integer    i;

  delay2 dut (.clock(clock), .reset(reset), .din(din), .dout(dout));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    @(negedge clock);
    @(negedge clock) reset = 0;
    // Each line: din sampled at one rising edge, and both stages after that edge.
    for (i = 0; i < 10; i = i + 1) begin
      din = pattern[9 - i];
      @(negedge clock);
      $display("cycle %0d: din=%b stage1=%b dout=%b", i, din, dut.stage1, dout);
    end
    $finish;
  end
endmodule
