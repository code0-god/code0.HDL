import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Acc) { dut =>
    dut.io.en.poke(true.B)
    dut.io.in.poke(3.U)
    dut.clock.step()
    dut.io.in.poke(4.U)
    dut.clock.step()
    // The wrong expectation: 3 + 4 is 7, not 8.
    dut.io.sum.expect(8.U, "running total after 3 + 4")
    println("not reached")
  }
}
