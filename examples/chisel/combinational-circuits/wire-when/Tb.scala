import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new Grade) { dut =>
    for ((level, force) <- Seq((0, false), (50, false), (150, false), (250, false), (250, true))) {
      dut.io.level.poke(level.U)
      dut.io.force.poke(force.B)
      val grade = dut.io.grade.peek().litValue
      val alarm = dut.io.alarm.peek().litValue
      println(s"SIMULATE level=$level force=$force grade=$grade alarm=$alarm")
    }
  }
}
