import chisel3._

class TooNarrow extends Module {
  val io = IO(new Bundle {
    val out = Output(UInt(3.W))
  })

  // Eight needs four bits, so a 3-bit literal cannot hold it.
  io.out := 8.U(3.W)
}

object Main extends App {
  println(circt.stage.ChiselStage.emitCHIRRTL(new TooNarrow))
}
