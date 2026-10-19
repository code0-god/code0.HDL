import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Doubler(3)) { dut =>
    for (value <- Seq(1, 3, 5)) {
      dut.io.in.poke(value.U)
      println(s"SIMULATE in=$value out=${dut.io.out.peek().litValue}")
    }
  }
}
