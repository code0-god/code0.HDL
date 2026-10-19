import chisel3._

class Passthrough extends Module {
  val io = IO(new Bundle {
    val in  = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })

  // Scala = tries to rebind the val; hardware wiring needs :=.
  io.out = io.in
}

object Main extends App {
  println(circt.stage.ChiselStage.emitCHIRRTL(new Passthrough))
}
