module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [3:0] req;
  reg  [7:0] d0, d1, d2, d3;
  wire [7:0] out;
  integer    r, s;
  reg  [7:0] exp;

  LowestRequest dut (.clock(clock), .reset(reset), .io_req(req),
                     .io_data_0(d0), .io_data_1(d1), .io_data_2(d2), .io_data_3(d3), .io_out(out));

  initial begin
    #1 reset = 0;
    for (s = 0; s < 3; s = s + 1) begin
      if (s == 0) begin d0 = 8'h11; d1 = 8'h22; d2 = 8'h44; d3 = 8'h88; end
      if (s == 1) begin d0 = 8'hc3; d1 = 8'h5a; d2 = 8'h0f; d3 = 8'hf0; end
      if (s == 2) begin d0 = 8'h01; d1 = 8'hfe; d2 = 8'h7d; d3 = 8'h80; end
      for (r = 0; r < 16; r = r + 1) begin
        req = r; #1;
        if (r[0]) exp = d0;
        else if (r[1]) exp = d1;
        else if (r[2]) exp = d2;
        else if (r[3]) exp = d3;
        else exp = 8'h00;
        if (out !== exp) begin
          $display("case set %0d req %b: expected 0x%02h, got 0x%02h", s, req, exp, out);
          $finish(1);
        end
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
