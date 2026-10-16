module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  wire [3:0] count;
  integer    i;
  integer    checks = 0;

  decade_counter dut (.clock(clock), .reset(reset), .count(count));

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
        $display("case %0d: expected count %0d, got %0d", checks, want, count);
        $finish(1);
      end
    end
  endtask

  initial begin
    tick; tick;
    expect_count(0);
    reset = 0;
    for (i = 1; i <= 35; i = i + 1) begin
      tick;
      expect_count(i % 10);
    end
    // count is 5 here; reset must wait for the next rising edge.
    #2 reset = 1; #1;
    expect_count(5);
    tick;
    expect_count(0);
    tick;
    expect_count(0);
    reset = 0;
    for (i = 1; i <= 9; i = i + 1) begin
      tick;
      expect_count(i);
    end
    reset = 1;
    tick;
    expect_count(0);
    reset = 0;
    for (i = 1; i <= 12; i = i + 1) begin
      tick;
      expect_count(i % 10);
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
