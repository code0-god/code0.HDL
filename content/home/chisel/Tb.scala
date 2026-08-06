import chisel3._
import chiseltest._
import chiseltest.RawTester.test
import chiseltest.simulator.WriteVcdAnnotation

object Main extends App {
  test(new Counter, Seq(WriteVcdAnnotation), "tb") { dut =>
    for (_ <- 0 to 7) {
      println(s"count = ${dut.io.value.peek().litValue}")
      dut.clock.step(1)
    }
  }
}
