package Hello;

(* synthesize *)
module mkTop(Empty);

  rule go;
    $display("Hello, BSV!");
    $finish(0);
  endrule

endmodule

endpackage
