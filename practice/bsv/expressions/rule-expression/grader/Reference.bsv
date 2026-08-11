package Main;

function Rules countToBound(Reg#(UInt#(4)) count, UInt#(4) bound);
  return rules
    rule increment (count < bound);
      count <= count + 1;
    endrule
  endrules;
endfunction

endpackage
