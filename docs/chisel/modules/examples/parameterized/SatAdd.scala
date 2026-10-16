import chisel3._

class SatAdd(width: Int) extends Module {
  // Scala checks the parameter before any hardware is built.
  require(width >= 2, s"SatAdd width must be at least 2, got $width")

  val io = IO(new Bundle {
    val a   = Input(UInt(width.W))
    val b   = Input(UInt(width.W))
    val sum = Output(UInt(width.W))
  })
  override def desiredName = s"SatAdd$width"

  // +& keeps the carry bit, so overflow is visible.
  val full = io.a +& io.b
  val max  = ((1 << width) - 1).U(width.W)
  io.sum := Mux(full(width), max, full(width - 1, 0))
}

class Top extends Module {
  val io = IO(new Bundle {
    val a      = Input(UInt(8.W))
    val b      = Input(UInt(8.W))
    val narrow = Output(UInt(4.W))
    val wide   = Output(UInt(8.W))
  })

  val add4 = Module(new SatAdd(4))
  val add8 = Module(new SatAdd(8))

  // The 4-bit instance only sees the low nibble of each input.
  add4.io.a := io.a(3, 0)
  add4.io.b := io.b(3, 0)
  add8.io.a := io.a
  add8.io.b := io.b

  io.narrow := add4.io.sum
  io.wide   := add8.io.sum
}
