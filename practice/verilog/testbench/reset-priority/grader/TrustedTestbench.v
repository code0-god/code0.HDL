module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        enable = 0;
  wire [3:0] count;
  integer    i;
  integer    checks = 0;

  event_counter dut (.clock(clock), .reset(reset), .enable(enable), .count(count));

  task tick;
    begin
      #5 clock = 1;
      #5 clock = 0;
    end
  endtask

  task expect_count(input [3:0] want);
    begin
      checks = checks + 1;
      if (count !== want) begin
        $display("case %0d: reset=%b enable=%b expected count %0d, got %0d",
                 checks, reset, enable, want, count);
        $finish(1);
      end
    end
  endtask

  initial begin
    // Reset while idle must still clear the register.
    tick;
    expect_count(0);
    reset = 0;
    tick; tick;
    expect_count(0);
    enable = 1;
    for (i = 1; i <= 18; i = i + 1) begin
      tick;
      expect_count(i % 16);
    end
    enable = 0;
    tick; tick;
    expect_count(2);
    // Reset is synchronous: nothing changes before the rising edge.
    #2 reset = 1; #1;
    expect_count(2);
    tick;
    expect_count(0);
    reset = 0; enable = 1;
    tick; tick; tick;
    expect_count(3);
    // Reset beats enable when both are high.
    reset = 1;
    tick;
    expect_count(0);
    tick;
    expect_count(0);
    reset = 0;
    tick;
    expect_count(1);
    enable = 0;
    tick;
    expect_count(1);
    enable = 1;
    tick;
    expect_count(2);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
