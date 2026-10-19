// Two registers that trade values on every rising edge.
module swap_nonblocking (
  input            clock,
  input            load,
  output reg [3:0] x,
  output reg [3:0] y
);
  // <= reads both old values first, then updates both registers.
  always @(posedge clock) begin
    if (load) begin x <= 4'd1; y <= 4'd2; end
    else      begin x <= y;    y <= x;    end
  end
endmodule

// The same text with = in place of <=.
module swap_blocking (
  input            clock,
  input            load,
  output reg [3:0] x,
  output reg [3:0] y
);
  // = updates x at once, so the next line reads the new x.
  always @(posedge clock) begin
    if (load) begin x = 4'd1; y = 4'd2; end
    else      begin x = y;    y = x;    end
  end
endmodule
