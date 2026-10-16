module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        din = 0;
  wire       dout;
  reg        s1_model, dout_model;
  reg        known = 0;
  reg [15:0] lfsr = 16'h1D2B;
  reg [23:0] pattern = 24'b1001_1010_0011_1000_0101_1100;
  integer    i;
  integer    checks = 0;

  delay2 dut (.clock(clock), .reset(reset), .din(din), .dout(dout));

  task check;
    begin
      checks = checks + 1;
      if (known && dout !== dout_model) begin
        $display("case %0d: reset=%b din=%b expected dout %b, got %b",
                 checks, reset, din, dout_model, dout);
        $finish(1);
      end
    end
  endtask

  // One clock period: inputs change while clock is low, the edge comes 5 units later.
  task cycle(input r, input d);
    begin
      reset = r; din = d;
      #2 check;
      #3 clock = 1;
      if (r) begin
        s1_model = 0; dout_model = 0; known = 1;
      end else begin
        dout_model = s1_model; s1_model = d;
      end
      #1 check;
      #4 clock = 0;
    end
  endtask

  initial begin
    cycle(1, 0); cycle(1, 1);
    for (i = 23; i >= 0; i = i - 1) cycle(0, pattern[i]);
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      cycle(0, lfsr[0]);
    end
    // Reset in the middle of a run clears both stages, not just the output.
    cycle(0, 1); cycle(0, 1); cycle(1, 1); cycle(0, 0); cycle(0, 0); cycle(0, 1);
    cycle(0, 0); cycle(0, 0); cycle(0, 0);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
