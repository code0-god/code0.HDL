import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Edge) { dut =>
    val pattern = Seq(0, 1, 1, 1, 0, 1, 0, 0)
    for ((v, cycle) <- pattern.zipWithIndex) {
      dut.io.in.poke((v == 1).B)
      val d = dut.io.delayed.peek().litValue
      val r = dut.io.rise.peek().litValue
      println(s"cycle=$cycle in=$v delayed=$d rise=$r")
      // The register samples in at this clock edge.
      dut.clock.step()
    }
  }
}
