module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        en = 0;
  wire       tick;
  reg  [2:0] expPhase;
  integer    i;

  TickDivider dut (.clock(clock), .reset(reset), .io_en(en), .io_tick(tick));

  always #5 clock = ~clock;

  task cycle(input integer n);
    begin
      #1;
      if (tick !== (en && expPhase == 4)) begin
        $display("case %0d: en=%b expected tick=%0d, got %b", n, en, en && expPhase == 4, tick);
        $finish(1);
      end
      @(posedge clock);
      if (reset) expPhase = 0;
      else if (en) expPhase = expPhase == 4 ? 0 : expPhase + 1;
      #1;
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    expPhase = 0;
    cycle(1); cycle(1);
    // Continuous enable.
    en = 1;
    for (i = 0; i < 12; i = i + 1) cycle(2);
    // Pauses of different lengths at every phase, including phase 4.
    for (i = 0; i < 40; i = i + 1) begin
      en = (i % 7) < 4;
      cycle(3);
    end
    en = 1; cycle(4); cycle(4); cycle(4); cycle(4);
    en = 0;
    for (i = 0; i < 5; i = i + 1) cycle(5);
    en = 1; cycle(6); cycle(6);
    // Single enabled cycles separated by pauses.
    for (i = 0; i < 24; i = i + 1) begin
      en = (i % 3) == 0;
      cycle(7);
    end
    // Reset in the middle of a group, and reset while enabled.
    en = 1; cycle(8); cycle(8);
    reset = 1; cycle(9);
    reset = 0;
    for (i = 0; i < 7; i = i + 1) cycle(10);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
