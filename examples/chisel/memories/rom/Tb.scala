import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new PrimeRom) { dut =>
    for (cycle <- 0 until 8) {
      val a = dut.io.addr.peek().litValue
      val d = dut.io.data.peek().litValue
      val w = dut.io.wrap.peek().litValue
      println(s"cycle=$cycle addr=$a data=$d wrap=$w")
      dut.clock.step()
    }
  }
}
