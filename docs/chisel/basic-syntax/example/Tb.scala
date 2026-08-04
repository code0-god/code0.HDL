import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Passthrough) { dut =>
    dut.io.in.poke(42.U)                                  // drive input
    dut.io.out.expect(42.U)                               // check output
    println(s"out = ${dut.io.out.peek().litValue}")       // print it
  }
}
