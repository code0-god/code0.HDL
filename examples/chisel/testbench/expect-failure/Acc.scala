import chisel3._

class Acc extends Module {
  val io = IO(new Bundle {
    val en   = Input(Bool())
    val in   = Input(UInt(8.W))
    val next = Output(UInt(8.W))
    val sum  = Output(UInt(8.W))
  })
  val acc = RegInit(0.U(8.W))
  // next is combinational: it follows a poke without a clock step.
  io.next := acc + io.in
  when (io.en) {
    acc := io.next
  }
  io.sum := acc
}
