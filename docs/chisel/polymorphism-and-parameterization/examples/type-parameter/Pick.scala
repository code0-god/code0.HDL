import chisel3._

class Pixel extends Bundle {
  val r = UInt(8.W)
  val g = UInt(8.W)
  val b = UInt(8.W)
}

object Choose {
  // A generic function: both choices must share one type T.
  def apply[T <: Data](sel: Bool, whenFalse: T, whenTrue: T): T =
    Mux(sel, whenTrue, whenFalse)
}

class Pick[T <: Data](gen: T) extends Module {
  // gen is a Chisel type; it only shapes the ports.
  val io = IO(new Bundle {
    val sel = Input(Bool())
    val a   = Input(gen)
    val b   = Input(gen)
    val out = Output(gen)
  })
  // Runs once per instance, after T is already fixed.
  println(s"ELABORATE Pick of ${gen.getClass.getSimpleName}, ${gen.getWidth} bits")
  io.out := Choose(io.sel, io.a, io.b)
}
