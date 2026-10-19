module tb;
  reg        clock = 0;
  reg        reset = 0, enable = 0;
  wire [2:0] count;
  reg  [2:0] model;
  integer    checks = 0, errors = 0, edge_time, first_bad = -1;

  wrap_counter dut (.clock(clock), .reset(reset), .enable(enable), .count(count));

  always #5 clock = ~clock;

  initial begin
    $dumpfile("dump.vcd");
    $dumpvars(0, tb);
  end

  // One cycle: drive on the falling edge, update the model at the rising edge, compare.
  task step(input r, input e);
    begin
      @(negedge clock);
      reset = r; enable = e;
      @(posedge clock);
      edge_time = $time;
      if (r)      model = 3'd0;
      else if (e) model = (model == 3'd5) ? 3'd0 : model + 3'd1;
      #1;
      checks = checks + 1;
      if (count !== model) begin
        errors = errors + 1;
        if (first_bad < 0) first_bad = edge_time;
        $display("MISMATCH edge t=%0d reset=%b enable=%b count=%0d model=%0d",
                 edge_time, r, e, count, model);
      end
    end
  endtask

  initial begin
    // Only normal cases so far.
    step(1, 0);
    step(0, 1); step(0, 1);
    step(0, 0);
    step(0, 1);
    $display("SELF-CHECK checks=%0d errors=%0d", checks, errors);
    if (errors == 0) $display("RESULT PASS");
    else             $display("RESULT FAIL first mismatch at t=%0d", first_bad);
    $finish;
  end
endmodule
