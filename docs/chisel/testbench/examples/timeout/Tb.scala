import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Waiter) { dut =>
    dut.clock.setTimeout(20)
    dut.io.start.poke(true.B)
    dut.clock.step()
    // The bug: start drops after one cycle, so done never rises.
    dut.io.start.poke(false.B)
    var cycles = 1
    while (!dut.io.done.peek().litToBoolean) {
      dut.clock.step()
      cycles += 1
    }
    println(s"DONE after $cycles cycles")
  }
}
