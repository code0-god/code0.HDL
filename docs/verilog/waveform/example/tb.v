module tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [7:0] count;

  counter dut (
    .clock(clock),
    .reset(reset),
    .count(count)
  );

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    #12 reset = 0;
  end

  always @(posedge clock) if (!reset) begin
    $display("count = %0d", count);
    if (count == 5) $finish;
  end
endmodule
