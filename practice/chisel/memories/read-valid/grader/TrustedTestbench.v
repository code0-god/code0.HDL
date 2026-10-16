module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        wen = 0;
  reg  [3:0] waddr = 0;
  reg  [7:0] wdata = 0;
  reg        ren = 0;
  reg  [3:0] raddr = 0;
  wire [7:0] rdata;
  wire       rvalid;
  reg  [7:0] model [0:15];
  reg        expValid;
  reg  [7:0] expData;
  reg  [15:0] lfsr;
  integer    i;

  Scratchpad dut (
    .clock(clock), .reset(reset),
    .io_wen(wen), .io_waddr(waddr), .io_wdata(wdata),
    .io_ren(ren), .io_raddr(raddr),
    .io_rdata(rdata), .io_rvalid(rvalid)
  );

  always #5 clock = ~clock;

  // Check rvalid (and rdata whenever a word is due), then pass one rising edge.
  task cycle(input integer n);
    begin
      #1;
      if (rvalid !== expValid) begin
        $display("case %0d: expected rvalid=%0d, got %b", n, expValid, rvalid);
        $finish(1);
      end
      if (expValid && rdata !== expData) begin
        $display("case %0d: expected rdata=%0d, got %0d", n, expData, rdata);
        $finish(1);
      end
      @(posedge clock);
      expValid = !reset && ren;
      expData = model[raddr];
      if (!reset && wen) model[waddr] = wdata;
      #1;
    end
  endtask

  initial begin
    // A read request is already present while reset is held.
    ren = 1;
    raddr = 0;
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    ren = 0;
    expValid = 0;
    expData = 0;
    // Nothing was requested outside reset yet.
    cycle(1);
    // Fill every address.
    wen = 1;
    for (i = 0; i < 16; i = i + 1) begin
      waddr = i;
      wdata = 8'h30 + i * 7;
      cycle(2);
    end
    wen = 0;
    // Single reads separated by idle cycles, with the address moving on.
    for (i = 0; i < 16; i = i + 1) begin
      ren = 1; raddr = i; cycle(3);
      ren = 0; raddr = 15 - i; cycle(4);
    end
    // Back-to-back reads with a different address every cycle.
    for (i = 0; i < 16; i = i + 1) begin
      ren = 1; raddr = (i * 5) % 16; cycle(5);
    end
    ren = 0; cycle(6); cycle(6);
    // Mixed traffic: writes and reads to different addresses in the same cycle.
    lfsr = 16'h1d0f;
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      ren = lfsr[0];
      raddr = lfsr[5:2];
      wen = lfsr[1];
      waddr = lfsr[9:6];
      wdata = lfsr[15:8];
      if (wen && ren && waddr == raddr) waddr = raddr + 1;
      cycle(7);
    end
    wen = 0;
    // Reset while a read is requested.
    ren = 1; raddr = 3; cycle(8);
    reset = 1; cycle(9);
    reset = 0; ren = 0; cycle(10);
    cycle(11);
    ren = 1; raddr = 9; cycle(12);
    ren = 0; cycle(13);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
