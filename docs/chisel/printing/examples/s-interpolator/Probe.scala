import chisel3._

class Probe extends Module {
  val in = IO(Input(UInt(8.W)))
  // The s-interpolator would format the Scala object, not the wire value.
  printf(s"in = $in\n")
}

object Main extends App {
  println(circt.stage.ChiselStage.emitCHIRRTL(new Probe))
}
