package StringLiterals;

(* synthesize *)
module mkTop(Empty);

  rule show;
    // A string literal ends on the source line it starts on.
    $display("plain            = %s", "BSV");
    // Escapes put a quote or a backslash into the string.
    $display("quoted           = \"BSV\" \\");
    // Tab and newline are written as escapes, not as literal characters.
    $display("tabbed           = a\tb");
    // An octal escape takes three digits, a hexadecimal escape takes two.
    $display("octal escape     = %s", "\102\123\126");
    // An octal escape consumes exactly three digits; the trailing 4 is literal.
    $display("octal then digit = %s", "\1024");
    $display("hex escape       = %s", "\x42\x53\x56");
    $finish(0);
  endrule

endmodule

endpackage
