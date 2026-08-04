import chisel3._
import chiseltest._
import chiseltest.RawTester.test
import chiseltest.simulator.WriteVcdAnnotation

object Main extends App {
  // chiseltest drives the clock and reads the port, so the testbench observes
  // the design from outside rather than printing from inside it.
  test(new Counter, Seq(WriteVcdAnnotation), "tb") { dut =>
    for (_ <- 0 to 5) {
      println(s"count = ${dut.io.value.peek().litValue}")
      dut.clock.step(1)
    }
  }
}
