module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [6:0] data;
  wire [7:0] frame;
  integer x;

  ParityFrame dut (.clock(clock), .reset(reset), .io_data(data), .io_frame(frame));

  initial begin
    #1 reset = 0;
    for (x = 0; x < 128; x = x + 1) begin
      data = x; #1;
      if (frame !== {^data, data}) begin
        $display("case data=%h: expected %h, got %h", data, {^data, data}, frame);
        $finish(1);
      end
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
