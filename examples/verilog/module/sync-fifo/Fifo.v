// A synchronous FIFO of DEPTH words, each WIDTH bits wide.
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
      // Both accepted at once: one word in, one word out, count unchanged.
      count <= count + do_push - do_pop;
    end
  end

  // While nonempty, the oldest word is visible at dout through an asynchronous read.
  assign dout  = mem[rd_ptr];
  assign full  = (count == DEPTH);
  assign empty = (count == 5'd0);
endmodule
