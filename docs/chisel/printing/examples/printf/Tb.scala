import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Tracer) { dut =>
    // printf is silent while reset is high.
    dut.reset.poke(true.B)
    dut.clock.step()
    dut.reset.poke(false.B)
    println("TB reset released")
    for (v <- Seq(65, 0, 255)) {
      dut.io.in.poke(v.U)
      println(s"TB poke $v")
      dut.clock.step()
    }
    println("TB done")
  }
}
