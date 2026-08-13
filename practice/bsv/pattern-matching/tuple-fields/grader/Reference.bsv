package Main;

function Bit#(8) joinFields(Tuple2#(Bit#(4), Bit#(4)) fields);
  match {.upper, .lower} = fields;
  return { upper, lower };
endfunction

endpackage
