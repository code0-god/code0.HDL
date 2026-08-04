import chisel3._

class Passthrough extends Module {
  val io = IO(new Bundle {
    val in  = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })

  io.out := io.in   // := is Chisel's hardware assignment, not Scala assignment
}
