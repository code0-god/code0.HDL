import chisel3._

class Pixel extends Bundle {
  val r = UInt(5.W)
  val g = UInt(6.W)
  val b = UInt(5.W)
}

class PixelPack extends Module {
  val io = IO(new Bundle {
    val in     = Input(new Pixel)
    val packed = Output(UInt(16.W))
    val raw    = Input(UInt(16.W))
    val green  = Output(UInt(6.W))
  })
  println(s"WIDTH Pixel=${(new Pixel).getWidth}")

  // The first declared field lands in the most significant bits.
  io.packed := io.in.asUInt
  // asTypeOf reads the same bits back through the Bundle layout.
  io.green := io.raw.asTypeOf(new Pixel).g
}
