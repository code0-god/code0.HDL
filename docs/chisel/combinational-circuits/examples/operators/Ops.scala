import chisel3._
import chisel3.util.Cat

class Ops extends Module {
  val io = IO(new Bundle {
    val x    = Input(UInt(8.W))
    val y    = Input(UInt(8.W))
    val and  = Output(UInt(8.W))
    val or   = Output(UInt(8.W))
    val xor  = Output(UInt(8.W))
    val notX = Output(UInt(8.W))
    val hiX  = Output(UInt(4.W))
    val msbX = Output(Bool())
    val swap = Output(UInt(8.W))
    val allX = Output(Bool())
    val anyX = Output(Bool())
    val parX = Output(Bool())
    val same = Output(Bool())
  })

  io.and  := io.x & io.y
  io.or   := io.x | io.y
  io.xor  := io.x ^ io.y
  io.notX := ~io.x
  // A bit field is written (high, low); bit 0 is the least significant.
  io.hiX  := io.x(7, 4)
  io.msbX := io.x(7)
  // Cat places its first argument in the most significant bits.
  io.swap := Cat(io.x(3, 0), io.x(7, 4))
  // Reductions fold every bit of x into one Bool.
  io.allX := io.x.andR
  io.anyX := io.x.orR
  io.parX := io.x.xorR
  // === builds a comparator; Scala == would compare Scala objects.
  io.same := io.x === io.y
}
