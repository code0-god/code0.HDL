import chisel3._

// Explicit encodings must increase; the gaps are not legal opcodes.
object Opcode extends ChiselEnum {
  val load  = Value(0x03.U)
  val imm   = Value(0x13.U)
  val store = Value(0x23.U)
}

class Decode extends Module {
  val io = IO(new Bundle {
    val raw    = Input(UInt(6.W))
    val valid  = Output(Bool())
    val bits   = Output(UInt(6.W))
    val memory = Output(Bool())
  })
  // safe returns the enum plus a flag that is true only for a declared value.
  val (op, valid) = Opcode.safe(io.raw)
  io.valid  := valid
  io.bits   := op.asUInt
  io.memory := valid && op.isOneOf(Opcode.load, Opcode.store)
}
