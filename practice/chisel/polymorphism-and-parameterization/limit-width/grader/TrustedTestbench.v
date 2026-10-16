module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        en = 0;
  wire [7:0] c0, c1, c2;
  wire       a0, a1, a2;
  integer    i, n, m0, m1, m2;
  reg [31:0] lfsr;

  CounterBank dut (.clock(clock), .reset(reset), .io_en(en),
                   .io_counts_0(c0), .io_counts_1(c1), .io_counts_2(c2),
                   .io_atLimit_0(a0), .io_atLimit_1(a1), .io_atLimit_2(a2));

  always #5 clock = ~clock;

  task check;
    begin
      if (c0 !== m0 || c1 !== m1 || c2 !== m2) begin
        $display("case %0d: expected counts %0d,%0d,%0d, got %0d,%0d,%0d", n, m0, m1, m2, c0, c1, c2);
        $finish(1);
      end
      if (a0 !== (m0 == 5) || a1 !== (m1 == 8) || a2 !== (m2 == 16)) begin
        $display("case %0d: atLimit wrong for counts %0d,%0d,%0d", n, m0, m1, m2);
        $finish(1);
      end
    end
  endtask

  task run;
    input integer cycles;
    input integer mode;
    begin
      for (i = 0; i < cycles; i = i + 1) begin
        @(negedge clock);
        lfsr = {lfsr[30:0], lfsr[31] ^ lfsr[21] ^ lfsr[1] ^ lfsr[0]};
        en = (mode == 1) ? 1 : (mode == 0) ? 0 : lfsr[2];
        #1 check;
        @(posedge clock);
        if (en) begin
          m0 = (m0 == 5) ? 0 : m0 + 1;
          m1 = (m1 == 8) ? 0 : m1 + 1;
          m2 = (m2 == 16) ? 0 : m2 + 1;
        end
        n = n + 1;
      end
    end
  endtask

  initial begin
    n = 0; m0 = 0; m1 = 0; m2 = 0;
    lfsr = 32'h6b8b4567;
    @(posedge clock);
    @(posedge clock);
    @(negedge clock);
    reset = 0;
    run(40, 1);
    run(5, 0);
    run(60, 2);
    @(negedge clock);
    en = 0;
    reset = 1;
    @(posedge clock);
    @(negedge clock);
    reset = 0;
    m0 = 0; m1 = 0; m2 = 0;
    run(20, 1);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
