import chisel3._

class Adder extends Module {
  val io = IO(new Bundle {
    val a      = Input(UInt(8.W))
    val b      = Input(UInt(8.W))
    val plain  = Output(UInt(9.W))
    val expand = Output(UInt(9.W))
    val low    = Output(UInt(4.W))
  })

  val plainSum  = io.a + io.b
  val expandSum = io.a +& io.b
  // Operator result widths are decided during elaboration.
  println(s"WIDTH a+b=${plainSum.getWidth} a+&b=${expandSum.getWidth}")

  // A 9-bit port cannot recover a carry that + already dropped.
  io.plain  := plainSum
  io.expand := expandSum
  // Connecting 8 bits to a 4-bit port keeps only the low bits.
  io.low := io.a
}
