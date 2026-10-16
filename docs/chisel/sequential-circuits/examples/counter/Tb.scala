import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Blinker(3)) { dut =>
    for (cycle <- 0 until 9) {
      val c = dut.io.count.peek().litValue
      val p = dut.io.pulse.peek().litValue
      val w = dut.io.wave.peek().litValue
      println(s"cycle=$cycle count=$c pulse=$p wave=$w")
      dut.clock.step()
    }
  }
}
