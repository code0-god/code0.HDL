import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Counter) { dut =>
    for (_ <- 0 until 6) {
      println(s"count = ${dut.io.value.peek().litValue}")
      dut.clock.step(1)
    }
  }
}
