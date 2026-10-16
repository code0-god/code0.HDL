module tb;
  reg        clock = 0;
  reg        clear = 0, add = 0;
  reg  [7:0] in = 0;
  wire [7:0] acc;
  reg  [7:0] model;
  integer    checks = 0, errors = 0;

  accumulator dut (.clock(clock), .clear(clear), .add(add), .in(in), .acc(acc));

  always #5 clock = ~clock;

  // Apply one cycle of inputs, then compare the DUT with the model.
  task step(input c, input a, input [7:0] value);
    begin
      @(negedge clock);
      clear = c; add = a; in = value;
      @(posedge clock);
      if (c)      model = 8'd0;
      else if (a) model = model + value;
      #1;
      checks = checks + 1;
      if (acc !== model) begin
        errors = errors + 1;
        $display("MISMATCH check %0d: acc=%0d model=%0d", checks, acc, model);
      end
    end
  endtask

  // A watchdog ends a run that would otherwise never finish.
  initial begin
    #1000 $fatal(1, "TIMEOUT: no result after 1000 time units");
  end

  initial begin
    step(1, 0, 0);
    step(0, 1, 8'd10);
    step(0, 1, 8'd20);
    step(0, 0, 8'd99);
    step(1, 1, 8'd5);
    step(0, 1, 8'd200);
    step(0, 1, 8'd100);
    $display("SELF-CHECK checks=%0d errors=%0d acc=%0d", checks, errors, acc);
    if (errors == 0) $display("RESULT PASS");
    else             $display("RESULT FAIL");
    $finish;
  end
endmodule
