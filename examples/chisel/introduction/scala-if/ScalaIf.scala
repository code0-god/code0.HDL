import chisel3._

class Select extends Module {
  val io = IO(new Bundle {
    val sel = Input(Bool())
    val a   = Input(UInt(8.W))
    val b   = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })

  // Scala if needs a Scala Boolean while the module is being built.
  if (io.sel) {
    io.out := io.a
  } else {
    io.out := io.b
  }
}

object Main extends App {
  println(circt.stage.ChiselStage.emitCHIRRTL(new Select))
}
