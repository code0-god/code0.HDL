module practice_tb;
  reg        clock = 0;
  reg        reset = 1;
  reg  [7:0] inData = 0;
  reg        inValid = 0;
  reg  [3:0] inTag = 0;
  wire [7:0] outData;
  wire       outValid;
  wire [3:0] outTag;
  reg  [7:0] expData;
  reg        expValid;
  reg  [3:0] expTag;
  reg  [15:0] lfsr;
  integer    i;

  Retime dut (
    .clock(clock), .reset(reset),
    .io_in_data(inData), .io_in_valid(inValid), .io_in_tag(inTag),
    .io_out_data(outData), .io_out_valid(outValid), .io_out_tag(outTag)
  );

  always #5 clock = ~clock;

  // Present one request, pass one rising edge, then expect it on every output field.
  task send(input integer n, input [7:0] d, input v, input [3:0] t);
    begin
      inData = d; inValid = v; inTag = t;
      @(posedge clock);
      expData = d; expValid = v; expTag = t;
      #1;
      inData = ~d; inValid = ~v; inTag = ~t;
      #1;
      if (outData !== expData || outValid !== expValid || outTag !== expTag) begin
        $display("case %0d: expected data=%0d valid=%0d tag=%0d, got data=%0d valid=%b tag=%0d", n, expData, expValid, expTag, outData, outValid, outTag);
        $finish(1);
      end
    end
  endtask

  initial begin
    @(posedge clock); #1;
    @(posedge clock); #1;
    reset = 0;
    send(1, 8'd10, 1, 4'd1);
    send(2, 8'd20, 1, 4'd2);
    send(3, 8'd30, 0, 4'd3);
    send(4, 8'd255, 1, 4'd15);
    send(5, 8'd0, 0, 4'd0);
    // A changing tag under a constant data word.
    for (i = 0; i < 16; i = i + 1) send(6, 8'h55, 1, i);
    lfsr = 16'h2f6b;
    for (i = 0; i < 300; i = i + 1) begin
      lfsr = {lfsr[14:0], lfsr[15] ^ lfsr[13] ^ lfsr[12] ^ lfsr[10]};
      send(7, lfsr[15:8], lfsr[0], lfsr[4:1]);
    end
    $display("PRACTICE_PASS");
    $finish;
  end
endmodule
