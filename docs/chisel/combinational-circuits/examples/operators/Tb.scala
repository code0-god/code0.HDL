import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new Ops) { dut =>
    for ((x, y) <- Seq((0xc5, 0x0f), (0xff, 0xff), (0x00, 0x80))) {
      dut.io.x.poke(x.U)
      dut.io.y.poke(y.U)
      def v(p: Data) = p.peek().litValue
      println(f"SIMULATE x=$x%02x y=$y%02x and=${v(dut.io.and)}%02x or=${v(dut.io.or)}%02x " +
        f"xor=${v(dut.io.xor)}%02x not=${v(dut.io.notX)}%02x hi=${v(dut.io.hiX)}%x " +
        f"msb=${v(dut.io.msbX)} swap=${v(dut.io.swap)}%02x all=${v(dut.io.allX)} " +
        f"any=${v(dut.io.anyX)} par=${v(dut.io.parX)} same=${v(dut.io.same)}")
    }
  }
}
