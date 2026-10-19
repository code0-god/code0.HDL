module tb;
  reg        clock = 0;
  reg        load = 1;
  wire [3:0] nx, ny, bx, by;
  integer    cycle = 0;

  swap_nonblocking good (.clock(clock), .load(load), .x(nx), .y(ny));
  swap_blocking    bad  (.clock(clock), .load(load), .x(bx), .y(by));

  always #5 clock = ~clock;

  // Sample on the falling edge, when every register has settled.
  always @(negedge clock) begin
    $display("CYCLE %0d load=%b nonblocking x=%0d y=%0d blocking x=%0d y=%0d",
             cycle, load, nx, ny, bx, by);
    cycle = cycle + 1;
    load = 0;
    if (cycle == 4) $finish;
  end
endmodule
