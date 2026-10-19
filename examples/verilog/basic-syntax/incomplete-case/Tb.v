module tb;
  reg  [1:0] sel;
  reg        a = 0, b = 0, c = 0, d = 0;
  wire       y;
  // What a complete multiplexer would output, for comparison.
  wire       full = (sel == 2'd0) ? a : (sel == 2'd1) ? b : (sel == 2'd2) ? c : d;

  mux4_missing dut (.sel(sel), .a(a), .b(b), .c(c), .d(d), .y(y));

  task show(input integer n);
    #1 $display("STEP %0d sel=%0d a=%b d=%b -> y=%b full=%b", n, sel, a, d, y, full);
  endtask

  initial begin
    sel = 3; d = 1;   show(1);
    sel = 0; a = 1;   show(2);
    sel = 3; d = 0;   show(3);
    a = 0;            show(4);
    sel = 1;          show(5);
    $finish;
  end
endmodule
