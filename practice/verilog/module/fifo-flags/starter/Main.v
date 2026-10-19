// A synchronous FIFO: count, full and empty decide which pushes and pops take effect.
module sync_fifo #(
  parameter WIDTH = 8,
  parameter DEPTH = 4
) (
  input              clock,
  input              reset,
  input              push,
  input  [WIDTH-1:0] din,
  input              pop,
  output [WIDTH-1:0] dout,
  output             full,
  output             empty,
  output reg   [4:0] count
);
  reg [WIDTH-1:0] mem [0:DEPTH-1];
  // The pointers wrap explicitly, so DEPTH need not be a power of two (up to 16).
  reg [3:0] wr_ptr, rd_ptr;

  // A push when full and a pop when empty are ignored.
  wire do_push = push && !full;
  wire do_pop  = pop  && !empty;

  always @(posedge clock) begin
    if (reset) begin
      wr_ptr <= 4'd0;
      rd_ptr <= 4'd0;
      count  <= 5'd0;
    end else begin
      if (do_push) begin
        mem[wr_ptr] <= din;
        wr_ptr <= (wr_ptr == DEPTH - 1) ? 4'd0 : wr_ptr + 4'd1;
      end
      if (do_pop)
        rd_ptr <= (rd_ptr == DEPTH - 1) ? 4'd0 : rd_ptr + 4'd1;
      // TODO: keep count equal to the number of stored words.
      count <= count;
    end
  end

  assign dout = mem[rd_ptr];
  // TODO: full when DEPTH words are stored, empty when none are.
  assign full  = 1'b0;
  assign empty = 1'b0;
endmodule

// ---- public testbench: read-only below this line ----
module tb;
  reg        clock = 0;
  reg        reset = 1, push = 0, pop = 0;
  reg  [7:0] din = 0;
  wire [7:0] dout;
  wire       full, empty;
  wire [4:0] count;
  integer    c;

  sync_fifo dut (.clock(clock), .reset(reset), .push(push), .din(din), .pop(pop),
                 .dout(dout), .full(full), .empty(empty), .count(count));

  always #5 clock = ~clock;

  // Each line is one cycle: the inputs driven during it and the outputs visible
  // before the rising edge that ends it.
  task cycle(input p, input [7:0] d, input q);
    begin
      @(negedge clock);
      push = p; din = d; pop = q;
      #1 $display("cycle %0d: push=%b din=%h pop=%b | count=%0d full=%b empty=%b dout=%h",
                  c, push, din, pop, count, full, empty, dout);
      c = c + 1;
    end
  endtask

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
    @(negedge clock) reset = 0;
    c = 0;
    cycle(0, 8'h00, 1);
    cycle(1, 8'h10, 0);
    cycle(1, 8'h20, 0);
    cycle(1, 8'h30, 0);
    cycle(1, 8'h40, 0);
    cycle(1, 8'h50, 0);
    cycle(1, 8'h60, 1);
    cycle(0, 8'h00, 1);
    cycle(0, 8'h00, 1);
    cycle(0, 8'h00, 1);
    cycle(0, 8'h00, 1);
    cycle(1, 8'h70, 1);
    cycle(0, 8'h00, 0);
    $finish;
  end
endmodule
