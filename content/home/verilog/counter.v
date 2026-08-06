// A two-bit counter and the testbench that drives it, in one file.
module counter (
  input            clock,
  input            reset,
  // Initialised so the trace starts at a known value rather than at x, the
  // way the other two languages' registers do.
  output reg [1:0] count = 0
);
  always @(posedge clock) begin
    if (reset) count <= 0;
    else       count <= count + 1;
  end
endmodule

module tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [1:0] count;
  integer    ticks = 0;

  counter dut (clock, reset, count);

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    #12 reset = 0;
  end

  always @(posedge clock) if (!reset) begin
    $display("count = %0d", count);
    ticks = ticks + 1;
    if (ticks == 8) $finish;
  end
endmodule
