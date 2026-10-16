module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [3:0] duty = 0;
  wire       pwm;
  reg  [2:0] expCount;
  reg  [3:0] expLevel;
  integer    i;

  PwmLatch dut (.clock(clock), .reset(reset), .io_duty(duty), .io_pwm(pwm));

  always #5 clock = ~clock;

  task cycle(input integer n);
    begin
      #1;
      if (pwm !== (expCount < expLevel)) begin
        $display("case %0d: count=%0d level=%0d expected pwm=%0d, got %b", n, expCount, expLevel, expCount < expLevel, pwm);
        $finish(1);
      end
      @(posedge clock);
      if (reset) begin
        expCount = 0;
        expLevel = 0;
      end else begin
        if (expCount == 7) expLevel = duty;
        expCount = expCount + 1;
      end
      #1;
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    expCount = 0;
    expLevel = 0;
    // First period runs with level 0 whatever duty says.
    duty = 4'd5;
    for (i = 0; i < 8; i = i + 1) cycle(1);
    // Every duty value, changed at varying points inside a period.
    for (i = 0; i < 9 * 8; i = i + 1) begin
      if (i % 8 == (i / 8) % 8) duty = (i / 8 + 3) % 9;
      cycle(2);
    end
    // Duty changing on every cycle: only the value at the last cycle counts.
    for (i = 0; i < 32; i = i + 1) begin
      duty = (i * 5) % 16;
      cycle(3);
    end
    // Duty above 8 keeps pwm high for the whole period.
    duty = 4'd15;
    for (i = 0; i < 16; i = i + 1) cycle(4);
    // Reset in the middle of a period restarts count and level.
    duty = 4'd4;
    for (i = 0; i < 3; i = i + 1) cycle(5);
    reset = 1; cycle(6);
    reset = 0;
    for (i = 0; i < 20; i = i + 1) cycle(7);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
