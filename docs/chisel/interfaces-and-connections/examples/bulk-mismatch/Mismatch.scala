import chisel3._

class Link extends Bundle {
  val data  = Output(UInt(8.W))
  val valid = Output(Bool())
}

class TaggedLink extends Link {
  val tag = Output(UInt(4.W))
}

class Bridge extends Module {
  val io = IO(new Bundle {
    val in  = Flipped(new TaggedLink)
    val out = new Link
  })
  // <> pairs fields by name; tag has no partner on the left.
  io.out <> io.in
}

object Main extends App {
  println(circt.stage.ChiselStage.emitCHIRRTL(new Bridge))
}
