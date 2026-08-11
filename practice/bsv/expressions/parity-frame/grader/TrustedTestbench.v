`ifdef BSV_POSITIVE_RESET
  `define BSV_RESET_VALUE 1'b1
`else
  `define BSV_RESET_VALUE 1'b0
`endif

module mkTestbench(CLK, RST_N);
  input CLK;
  input RST_N;

  wire [7:0] dut_allZero;
  wire [7:0] dut_readyOnly;
  wire [7:0] dut_codeOne;
  wire [7:0] dut_sample;
  wire [7:0] dut_fieldsWithoutReady;
  wire [7:0] dut_allFields;
  wire [7:0] dut_alternating;
  wire [7:0] dut_mixed;

  mkPracticeDut dut(
    .CLK(CLK),
    .RST_N(RST_N),
    .allZero(dut_allZero),
    .RDY_allZero(),
    .readyOnly(dut_readyOnly),
    .RDY_readyOnly(),
    .codeOne(dut_codeOne),
    .RDY_codeOne(),
    .sample(dut_sample),
    .RDY_sample(),
    .fieldsWithoutReady(dut_fieldsWithoutReady),
    .RDY_fieldsWithoutReady(),
    .allFields(dut_allFields),
    .RDY_allFields(),
    .alternating(dut_alternating),
    .RDY_alternating(),
    .mixed(dut_mixed),
    .RDY_mixed()
  );

  always @(negedge CLK) begin
    if (RST_N != `BSV_RESET_VALUE) begin
      if (dut_allZero != 8'h00) begin
        $display("all-zero frame failed");
        $finish(1);
      end
      if (dut_readyOnly != 8'h81) begin
        $display("ready-only parity failed");
        $finish(1);
      end
      if (dut_codeOne != 8'h11) begin
        $display("code field parity failed");
        $finish(1);
      end
      if (dut_sample != 8'hd7) begin
        $display("sample frame failed");
        $finish(1);
      end
      if (dut_fieldsWithoutReady != 8'h7e) begin
        $display("body with even parity failed");
        $finish(1);
      end
      if (dut_allFields != 8'hff) begin
        $display("all-fields frame failed");
        $finish(1);
      end
      if (dut_alternating != 8'haa) begin
        $display("alternating frame failed");
        $finish(1);
      end
      if (dut_mixed != 8'h47) begin
        $display("mixed frame failed");
        $finish(1);
      end
      $display("PRACTICE_PASS");
      $finish(0);
    end
  end
endmodule
