module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        trig = 0;
  wire       out;
  reg  [2:0] expCount;
  integer    i;

  PulseStretch dut (.clock(clock), .reset(reset), .io_trig(trig), .io_out(out));

  always #5 clock = ~clock;

  task cycle(input integer n);
    begin
      #1;
      if (out !== (expCount != 0)) begin
        $display("case %0d: expected out=%0d, got %b", n, expCount != 0, out);
        $finish(1);
      end
      @(posedge clock);
      if (reset) expCount = 0;
      else if (trig) expCount = 3;
      else if (expCount != 0) expCount = expCount - 1;
      #1;
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    expCount = 0;
    cycle(1); cycle(1);
    // Single pulse and a long idle stretch.
    trig = 1; cycle(2);
    trig = 0;
    for (i = 0; i < 8; i = i + 1) cycle(3);
    // Retrigger with 2 and then 1 cycle left.
    trig = 1; cycle(4); trig = 0; cycle(4);
    trig = 1; cycle(5); trig = 0; cycle(5); cycle(5);
    trig = 1; cycle(6); trig = 0;
    for (i = 0; i < 5; i = i + 1) cycle(6);
    // Trigger held for several cycles.
    trig = 1;
    for (i = 0; i < 6; i = i + 1) cycle(7);
    trig = 0;
    for (i = 0; i < 5; i = i + 1) cycle(8);
    // Trigger on the cycle the pulse would end.
    trig = 1; cycle(9); trig = 0; cycle(9); cycle(9);
    trig = 1; cycle(10); trig = 0;
    for (i = 0; i < 5; i = i + 1) cycle(10);
    // Reset during a pulse, and reset while trig is high.
    trig = 1; cycle(11); trig = 0; cycle(11);
    reset = 1; cycle(12);
    reset = 0; cycle(13); cycle(13);
    trig = 1; reset = 1; cycle(14);
    trig = 0; reset = 0;
    for (i = 0; i < 3; i = i + 1) cycle(15);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
