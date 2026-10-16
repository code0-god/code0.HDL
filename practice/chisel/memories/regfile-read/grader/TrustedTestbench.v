module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        wen = 0;
  reg  [2:0] waddr = 0;
  reg  [7:0] wdata = 0;
  reg  [2:0] raddrA = 0;
  reg  [2:0] raddrB = 0;
  wire [7:0] rdataA;
  wire [7:0] rdataB;
  reg  [7:0] model [0:7];
  reg  [15:0] lfsr;
  integer    i;
  integer    j;

  RegFile dut (
    .clock(clock), .reset(reset),
    .io_wen(wen), .io_waddr(waddr), .io_wdata(wdata),
    .io_raddrA(raddrA), .io_raddrB(raddrB),
    .io_rdataA(rdataA), .io_rdataB(rdataB)
  );

  always #5 clock = ~clock;

  // Both read ports must show the registers' current contents in this cycle.
  task cycle(input integer n);
    begin
      #1;
      if (rdataA !== model[raddrA]) begin
        $display("case %0d: port A read r%0d, expected %0d, got %0d", n, raddrA, model[raddrA], rdataA);
        $finish(1);
      end
      if (rdataB !== model[raddrB]) begin
        $display("case %0d: port B read r%0d, expected %0d, got %0d", n, raddrB, model[raddrB], rdataB);
        $finish(1);
      end
      @(posedge clock);
      if (wen) model[waddr] = wdata;
      #1;
    end
  endtask

  // Write without checking reads; registers have no defined reset value.
  task load(input [2:0] r, input [7:0] v);
    begin
      wen = 1; waddr = r; wdata = v;
      @(posedge clock);
      model[r] = v;
      #1;
      wen = 0;
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    for (i = 0; i < 8; i = i + 1) load(i, 8'h80 + i * 13);
    // Every address pair, a new pair every cycle.
    for (i = 0; i < 8; i = i + 1) begin
      for (j = 0; j < 8; j = j + 1) begin
        raddrA = i; raddrB = 7 - j; cycle(1);
      end
    end
    // A write is visible from the cycle after its edge; the write cycle still shows the old value.
    raddrA = 4; raddrB = 5;
    wen = 1; waddr = 4; wdata = 8'h5a; cycle(2);
    wen = 0; cycle(3);
    wen = 1; waddr = 5; wdata = 8'hc3; cycle(4);
    wen = 0; raddrA = 5; raddrB = 4; cycle(5);
    // Mixed writes and reads with moving addresses.
    lfsr = 16'hb0b5;
    for (i = 0; i < 400; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      wen = lfsr[0];
      waddr = lfsr[3:1];
      wdata = lfsr[15:8];
      raddrA = lfsr[6:4];
      raddrB = lfsr[12:10];
      cycle(6);
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
