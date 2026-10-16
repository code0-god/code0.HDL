module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] temp;
  reg        fault;
  wire [1:0] speed;
  integer t, f, expected;

  FanControl dut (.clock(clock), .reset(reset), .io_temp(temp), .io_fault(fault), .io_speed(speed));

  initial begin
    #1 reset = 0;
    for (f = 0; f < 2; f = f + 1) begin
      for (t = 0; t < 256; t = t + 1) begin
        temp = t; fault = f; #1;
        if (f) expected = 3;
        else if (t >= 80) expected = 2;
        else if (t >= 50) expected = 1;
        else expected = 0;
        if (speed !== expected) begin
          $display("case temp=%0d fault=%0d: expected %0d, got %0d", t, f, expected, speed);
          $finish(1);
        end
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
