import chisel3._

class BareType extends Module {
  val io = IO(new Bundle {
    val out = Output(UInt(8.W))
  })

  // UInt(8.W) only describes a type; nothing in the circuit carries it.
  val zero = UInt(8.W)
  io.out := zero
}

object Main extends App {
  println(circt.stage.ChiselStage.emitCHIRRTL(new BareType))
}
