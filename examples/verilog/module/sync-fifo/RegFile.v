// A 4 x 8 register file: one write port, one address read two ways.
module regfile (
  input            clock,
  input            we,
  input      [1:0] waddr,
  input      [7:0] wdata,
  input      [1:0] raddr,
  output     [7:0] rdata_async,
  output reg [7:0] rdata_sync
);
  reg [7:0] mem [0:3];

  // Writes happen only at a rising edge.
  always @(posedge clock) begin
    if (we) mem[waddr] <= wdata;
    // A registered read: the word at raddr is captured at the edge.
    rdata_sync <= mem[raddr];
  end

  // An asynchronous read: rdata_async follows raddr and mem at once.
  assign rdata_async = mem[raddr];
endmodule
