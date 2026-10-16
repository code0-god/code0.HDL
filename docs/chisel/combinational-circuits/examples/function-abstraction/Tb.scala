import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new Ripple(4)) { dut =>
    for ((a, b) <- Seq((3, 5), (9, 7), (15, 15))) {
      dut.io.a.poke(a.U)
      dut.io.b.poke(b.U)
      println(s"SIMULATE a=$a b=$b sum=${dut.io.sum.peek().litValue}")
    }
  }
}
