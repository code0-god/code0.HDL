import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new PixelPack) { dut =>
    for ((r, g, b) <- Seq((31, 0, 0), (0, 63, 0), (0, 0, 31))) {
      dut.io.in.r.poke(r.U)
      dut.io.in.g.poke(g.U)
      dut.io.in.b.poke(b.U)
      println(f"PACK r=$r g=$g b=$b packed=${dut.io.packed.peek().litValue}%04x")
    }
    for (raw <- Seq(0x07e0, 0x1234)) {
      dut.io.raw.poke(raw.U)
      println(f"UNPACK raw=$raw%04x green=${dut.io.green.peek().litValue}")
    }
  }
}
