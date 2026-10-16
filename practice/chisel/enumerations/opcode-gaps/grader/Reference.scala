import chisel3._
import chiseltest._
import chiseltest.RawTester.test

// Encodings fixed by the instruction format; every other pattern is illegal.
object Opcode extends ChiselEnum {
  val load   = Value(0x03.U)
  val opImm  = Value(0x13.U)
  val store  = Value(0x23.U)
  val branch = Value(0x63.U)
  val jal    = Value(0x6f.U)
}

class OpcodeDecode extends Module {
  val io = IO(new Bundle {
    val raw     = Input(UInt(7.W))
    val valid   = Output(Bool())
    val bits    = Output(UInt(7.W))
    val memory  = Output(Bool())
    val control = Output(Bool())
  })
  val (op, valid) = Opcode.safe(io.raw)
  io.valid   := valid
  io.bits    := op.asUInt
  io.memory  := valid && op.isOneOf(Opcode.load, Opcode.store)
  io.control := valid && op.isOneOf(Opcode.branch, Opcode.jal)
}

object Main extends App {
  println(s"OPCODE width=${Opcode.getWidth}")
  test(new OpcodeDecode) { dut =>
    for (raw <- Seq(0x03, 0x13, 0x23, 0x63, 0x6f, 0x05)) {
      dut.io.raw.poke(raw.U)
      println(f"raw=0x$raw%02x valid=${dut.io.valid.peek().litValue} memory=${dut.io.memory.peek().litValue} control=${dut.io.control.peek().litValue}")
    }
  }
}
