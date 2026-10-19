module tb;
  reg        clock = 0;
  reg        we = 0, reset = 1, push = 0, pop = 0;
  reg  [1:0] waddr = 0, raddr = 0;
  reg  [7:0] wdata = 0, din = 0;
  wire [7:0] rdata_async, rdata_sync, dout;
  wire       full, empty;
  wire [4:0] count;
  integer    c = 0;

  regfile rf (.clock(clock), .we(we), .waddr(waddr), .wdata(wdata), .raddr(raddr),
              .rdata_async(rdata_async), .rdata_sync(rdata_sync));
  sync_fifo #(.WIDTH(8), .DEPTH(4)) fifo (.clock(clock), .reset(reset), .push(push),
              .din(din), .pop(pop), .dout(dout), .full(full), .empty(empty), .count(count));

  always #5 clock = ~clock;

  // Drive one cycle on the falling edge, then print what is visible during that cycle,
  // before the rising edge that ends it.
  task rf_cycle(input w, input [1:0] wa, input [7:0] wd, input [1:0] ra);
    begin
      @(negedge clock);
      we = w; waddr = wa; wdata = wd; raddr = ra;
      #1 $display("RF   c=%0d we=%b waddr=%0d wdata=%h raddr=%0d | async=%h sync=%h",
                  c, we, waddr, wdata, raddr, rdata_async, rdata_sync);
      c = c + 1;
    end
  endtask

  task fifo_cycle(input p, input [7:0] d, input q);
    begin
      @(negedge clock);
      push = p; din = d; pop = q;
      #1 $display("FIFO c=%0d push=%b din=%h pop=%b | count=%0d full=%b empty=%b dout=%h",
                  c, push, din, pop, count, full, empty, dout);
      c = c + 1;
    end
  endtask

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    rf_cycle(1, 0, 8'h11, 0);
    rf_cycle(1, 1, 8'h22, 0);
    rf_cycle(0, 0, 8'h00, 1);
    rf_cycle(0, 0, 8'h00, 1);
    // The FIFO was held in reset so far: release it and count cycles from 0 again.
    @(negedge clock) reset = 0;
    c = 0;
    fifo_cycle(1, 8'ha1, 0);
    fifo_cycle(1, 8'ha2, 0);
    fifo_cycle(1, 8'ha3, 0);
    fifo_cycle(1, 8'ha4, 0);
    fifo_cycle(1, 8'ha5, 0);
    fifo_cycle(1, 8'ha6, 1);
    fifo_cycle(1, 8'hb1, 1);
    fifo_cycle(0, 8'h00, 1);
    fifo_cycle(0, 8'h00, 1);
    fifo_cycle(0, 8'h00, 1);
    fifo_cycle(0, 8'h00, 1);
    fifo_cycle(0, 8'h00, 0);
    $finish;
  end
endmodule
