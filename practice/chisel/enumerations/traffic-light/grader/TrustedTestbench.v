module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        tick = 0;
  wire [1:0] light;
  wire       stop;
  integer    i, model, n;
  reg [31:0] pattern;

  TrafficLight dut (.clock(clock), .reset(reset), .io_tick(tick), .io_light(light), .io_stop(stop));

  always #5 clock = ~clock;

  task check;
    begin
      if (light !== model) begin
        $display("case %0d: expected light %0d, got %0d", n, model, light);
        $finish(1);
      end
      if (stop !== (model != 1)) begin
        $display("case %0d: light %0d expected stop %0d, got %0d", n, model, model != 1, stop);
        $finish(1);
      end
    end
  endtask

  task run;
    input integer cycles;
    begin
      for (i = 0; i < cycles; i = i + 1) begin
        @(negedge clock);
        tick = pattern[i % 32];
        #1 check;
        @(posedge clock);
        if (tick) model = (model + 1) % 3;
        n = n + 1;
      end
    end
  endtask

  initial begin
    n = 0;
    model = 0;
    @(posedge clock);
    @(posedge clock);
    @(negedge clock);
    reset = 0;
    pattern = 32'hffffffff; run(12);
    pattern = 32'h00000000; run(4);
    pattern = 32'h9b4e3a71; run(64);
    @(negedge clock);
    tick = 0;
    reset = 1;
    @(posedge clock);
    @(negedge clock);
    reset = 0;
    model = 0;
    pattern = 32'h5a5a3c3c; run(40);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
