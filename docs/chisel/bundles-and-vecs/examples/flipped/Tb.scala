import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new Stage) { dut =>
    for ((data, ready) <- Seq((41, true), (255, false))) {
      dut.up.data.poke(data.U)
      dut.down.ready.poke(ready.B)
      val out = dut.down.data.peek().litValue
      val back = dut.up.ready.peek().litValue
      println(s"SIMULATE up.data=$data down.ready=$ready down.data=$out up.ready=$back")
    }
  }
}
