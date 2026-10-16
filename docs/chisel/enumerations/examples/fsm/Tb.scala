import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  println(s"ENCODING ${State.all.mkString(" ")} width=${State.getWidth}")
  test(new Timer) { dut =>
    for (cycle <- 0 until 7) {
      // Pulse start for one cycle only.
      dut.io.start.poke((cycle == 0).B)
      println(s"cycle=$cycle state=${dut.io.state.peek()} done=${dut.io.done.peek().litValue}")
      dut.clock.step()
    }
  }
}
