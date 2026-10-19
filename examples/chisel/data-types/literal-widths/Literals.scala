import chisel3._

class Literals extends Module {
  val io = IO(new Bundle {
    val in       = Input(SInt(4.W))
    val wide     = Output(SInt(8.W))
    val bits     = Output(UInt(4.W))
    val widebits = Output(UInt(8.W))
  })

  // Literal widths are fixed while the generator runs.
  val lits = Seq(
    "5.U" -> 5.U,
    "5.S" -> 5.S,
    "-8.S" -> -8.S,
    "\"b1010\".U" -> "b1010".U,
    "\"h00ff\".U" -> "h00ff".U,
    "8.U(6.W)" -> 8.U(6.W),
    "true.B" -> true.B
  )
  for ((text, lit) <- lits) {
    println(s"WIDTH $text = ${lit.getWidth}")
  }

  // A narrow SInt connected to a wider SInt is sign-extended.
  io.wide := io.in
  // asUInt keeps the same bits and the same width.
  io.bits := io.in.asUInt
  // A narrow UInt connected to a wider UInt is zero-extended.
  io.widebits := io.in.asUInt
}
