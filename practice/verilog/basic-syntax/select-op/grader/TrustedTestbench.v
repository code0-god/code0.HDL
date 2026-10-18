module practice_tb;
  // Left undefined so the first assignment is a change the design's always @* sees.
  reg  [1:0] sel;
  reg  [3:0] a;
  reg  [3:0] b;
  wire [3:0] y;
  reg  [3:0] want;
  reg  [9:0] lfsr;
  integer    i;
  integer    checks = 0;

  select_op dut (.sel(sel), .a(a), .b(b), .y(y));

  function [3:0] expected(input [1:0] s, input [3:0] x, input [3:0] z);
    case (s)
      2'd0: expected = x & z;
      2'd1: expected = x | z;
      2'd2: expected = x ^ z;
      default: expected = ~(x | z);
    endcase
  endfunction

  task check;
    begin
      #1;
      checks = checks + 1;
      want = expected(sel, a, b);
      if (y !== want) begin
        $display("case %0d: sel=%0d a=%b b=%b expected y=%b, got %b", checks, sel, a, b, want, y);
        $finish(1);
      end
    end
  endtask

  initial begin
    // Every combination in counting order.
    for (i = 0; i < 1024; i = i + 1) begin
      {sel, a, b} = i[9:0];
      check;
    end
    // Every combination again in a scrambled order, so a value held from the
    // previous combination (a latch, a register) cannot pass by coincidence.
    lfsr = 10'h2b5;
    for (i = 0; i < 1023; i = i + 1) begin
      lfsr = {lfsr[8:0], lfsr[9] ^ lfsr[6]};
      {sel, a, b} = lfsr;
      check;
    end
    // Only sel changes: y must follow without a or b moving.
    a = 4'b1001; b = 4'b0011;
    sel = 2'd3; check;
    sel = 2'd0; check;
    sel = 2'd2; check;
    sel = 2'd1; check;
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
