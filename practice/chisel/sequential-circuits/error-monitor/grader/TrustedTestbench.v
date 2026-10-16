module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        err = 0;
  wire       seen;
  wire [3:0] errors;
  reg        expSeen;
  reg  [3:0] expErrors;
  integer    i;

  ErrorMonitor dut (.clock(clock), .reset(reset), .io_err(err), .io_seen(seen), .io_errors(errors));

  always #5 clock = ~clock;

  task cycle(input integer n);
    begin
      #1;
      if (seen !== expSeen) begin
        $display("case %0d: expected seen=%0d, got %b", n, expSeen, seen);
        $finish(1);
      end
      if (errors !== expErrors) begin
        $display("case %0d: expected errors=%0d, got %0d", n, expErrors, errors);
        $finish(1);
      end
      @(posedge clock);
      if (reset) begin
        expSeen = 0;
        expErrors = 0;
      end else if (err) begin
        expSeen = 1;
        expErrors = expErrors + 1;
      end
      #1;
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    expSeen = 0;
    expErrors = 0;
    // Nothing has happened yet.
    cycle(1); cycle(1); cycle(1);
    // One error, then a long quiet stretch.
    err = 1; cycle(2);
    err = 0;
    for (i = 0; i < 6; i = i + 1) cycle(3);
    // Sixteen errors wrap the counter back to zero while seen stays on.
    err = 1;
    for (i = 0; i < 15; i = i + 1) cycle(4);
    err = 0; cycle(5); cycle(5);
    // Reset with no error pending.
    reset = 1; cycle(6);
    reset = 0; cycle(7); cycle(7);
    err = 1; cycle(8);
    err = 0; cycle(9);
    // Reset while an error is present: reset wins.
    err = 1; reset = 1; cycle(10);
    err = 0; reset = 0; cycle(11); cycle(11);
    err = 1; cycle(12); cycle(12);
    err = 0; cycle(13);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
