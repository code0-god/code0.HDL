package Main;

function Int#(8) asSignedByte(Bit#(4) value);
  return signExtend(unpack(value));
endfunction

endpackage
