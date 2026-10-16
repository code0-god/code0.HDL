module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg        inValid = 0;
  reg  [7:0] inBits = 0;
  reg        outReady = 0;
  reg        open = 0;
  wire       inReady;
  wire       outValid;
  wire [7:0] outBits;
  reg  [15:0] lfsr;
  integer    i;
  integer    k;

  Valve dut (
    .clock(clock), .reset(reset),
    .io_in_ready(inReady), .io_in_valid(inValid), .io_in_bits(inBits),
    .io_out_ready(outReady), .io_out_valid(outValid), .io_out_bits(outBits),
    .io_open(open)
  );

  // A value leaves the producer exactly when the consumer receives it.
  task check(input integer n);
    begin
      #1;
      if (outValid !== (inValid & open)) begin
        $display("case %0d: valid=%0d open=%0d expected out.valid=%0d, got %b", n, inValid, open, inValid & open, outValid);
        $finish(1);
      end
      if (outValid && outBits !== inBits) begin
        $display("case %0d: expected out.bits=%0d, got %0d", n, inBits, outBits);
        $finish(1);
      end
      if (inValid && inReady !== (open & outReady)) begin
        $display("case %0d: open=%0d out.ready=%0d expected in.ready=%0d, got %b", n, open, outReady, open & outReady, inReady);
        $finish(1);
      end
      if ((inValid & inReady) !== (outValid & outReady)) begin
        $display("case %0d: producer and consumer disagree about a transfer", n);
        $finish(1);
      end
    end
  endtask

  always #5 clock = ~clock;

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    // Every combination of the three control inputs.
    for (k = 0; k < 8; k = k + 1) begin
      inValid = k[0]; open = k[1]; outReady = k[2];
      inBits = 8'h40 + k;
      check(1);
    end
    // A stream of values with random gating and backpressure.
    lfsr = 16'h7a31;
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      inValid = lfsr[0] | lfsr[3];
      open = lfsr[1];
      outReady = lfsr[2] | lfsr[4];
      inBits = lfsr[15:8];
      check(2);
      @(posedge clock); #1;
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
