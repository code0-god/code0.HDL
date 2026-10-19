import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Max4) { dut =>
    for (vs <- Seq(Seq(4, 9, 2, 7), Seq(1, 2, 3, 200), Seq(50, 50, 10, 10))) {
      for ((v, i) <- vs.zipWithIndex) dut.io.in(i).poke(v.U)
      println(s"SIMULATE in=${vs.mkString(",")} out=${dut.io.out.peek().litValue}")
    }
  }
}
