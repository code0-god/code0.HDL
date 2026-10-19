module practice_tb;
  reg        clock = 0;
  reg        reset = 1, push = 0, pop = 0;
  reg  [7:0] din = 0;
  wire [7:0] dout_a;
  wire [3:0] dout_b;
  wire       full_a, empty_a, full_b, empty_b;
  wire [4:0] count_a, count_b;
  reg  [7:0] qa [0:3];
  reg  [3:0] qb [0:2];
  integer    ha = 0, ca = 0, hb = 0, cb = 0;
  integer    in_a, out_a, in_b, out_b;
  reg [15:0] lfsr = 16'hACE1;
  integer    cycle = 0;
  integer    i;

  // The default 4 x 8 FIFO and a 3 x 4 one, so DEPTH and WIDTH must really be parameters.
  sync_fifo dut_a (.clock(clock), .reset(reset), .push(push), .din(din), .pop(pop),
                   .dout(dout_a), .full(full_a), .empty(empty_a), .count(count_a));
  sync_fifo #(.WIDTH(4), .DEPTH(3)) dut_b (.clock(clock), .reset(reset), .push(push),
                   .din(din[3:0]), .pop(pop), .dout(dout_b), .full(full_b), .empty(empty_b),
                   .count(count_b));

  task check;
    begin
      if (count_a !== ca || full_a !== (ca == 4) || empty_a !== (ca == 0)
          || (ca != 0 && dout_a !== qa[ha])) begin
        $display("cycle %0d, DEPTH 4: reset=%b push=%b pop=%b din=%h; expected count=%0d full=%b empty=%b dout=%h; got count=%0d full=%b empty=%b dout=%h",
                 cycle, reset, push, pop, din, ca, ca == 4, ca == 0, ca != 0 ? qa[ha] : 8'hxx,
                 count_a, full_a, empty_a, dout_a);
        $finish(1);
      end
      if (count_b !== cb || full_b !== (cb == 3) || empty_b !== (cb == 0)
          || (cb != 0 && dout_b !== qb[hb])) begin
        $display("cycle %0d, DEPTH 3: reset=%b push=%b pop=%b din=%h; expected count=%0d full=%b empty=%b dout=%h; got count=%0d full=%b empty=%b dout=%h",
                 cycle, reset, push, pop, din[3:0], cb, cb == 3, cb == 0, cb != 0 ? qb[hb] : 4'hx,
                 count_b, full_b, empty_b, dout_b);
        $finish(1);
      end
    end
  endtask

  // One clock period: inputs change while clock is low, the model follows the rising edge.
  task step(input r, input p, input q, input [7:0] d);
    begin
      reset = r; push = p; pop = q; din = d;
      #5 clock = 1;
      if (r) begin
        ha = 0; ca = 0; hb = 0; cb = 0;
      end else begin
        in_a = p && ca != 4;  out_a = q && ca != 0;
        if (in_a) qa[(ha + ca) % 4] = d;
        if (out_a) ha = (ha + 1) % 4;
        ca = ca + in_a - out_a;
        in_b = p && cb != 3;  out_b = q && cb != 0;
        if (in_b) qb[(hb + cb) % 3] = d[3:0];
        if (out_b) hb = (hb + 1) % 3;
        cb = cb + in_b - out_b;
      end
      #1 check;
      #4 clock = 0;
      cycle = cycle + 1;
    end
  endtask

  initial begin
    step(1, 0, 0, 0); step(1, 1, 1, 8'hff);
    // Pop while empty, fill past full, push and pop together while full.
    step(0, 0, 1, 0);
    for (i = 1; i <= 6; i = i + 1) step(0, 1, 0, 8'h10 * i + i);
    step(0, 1, 1, 8'h99);
    // Drain past empty, then push and pop together while empty.
    for (i = 0; i < 6; i = i + 1) step(0, 0, 1, 0);
    step(0, 1, 1, 8'h5a);
    step(0, 1, 1, 8'ha5);
    // Random traffic, first pushing more than popping, then the reverse.
    for (i = 0; i < 600; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      if (lfsr[15:10] == 6'd0) step(1, lfsr[0], lfsr[1], lfsr[9:2]);
      else if (i < 300)        step(0, lfsr[0] | lfsr[1], lfsr[2] & lfsr[3], lfsr[9:2]);
      else                     step(0, lfsr[0] & lfsr[1], lfsr[2] | lfsr[3], lfsr[9:2]);
    end
    // Reset while full clears everything.
    for (i = 0; i < 5; i = i + 1) step(0, 1, 0, 8'h33 + i);
    step(1, 1, 0, 8'h44);
    step(0, 0, 1, 0);
    step(0, 1, 0, 8'h77);
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
