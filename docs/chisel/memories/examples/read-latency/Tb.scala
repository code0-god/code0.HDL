import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new MemCompare) { dut =>
    // Write 11, 22, 33, 44 into addresses 0 to 3.
    dut.io.wen.poke(true.B)
    for (a <- 0 until 4) {
      dut.io.waddr.poke(a.U)
      dut.io.wdata.poke(((a + 1) * 11).U)
      dut.clock.step()
    }

    // Read the same address sequence from both memories.
    dut.io.wen.poke(false.B)
    for ((a, cycle) <- Seq(2, 0, 3, 1, 1).zipWithIndex) {
      dut.io.raddr.poke(a.U)
      val m = dut.io.asyncOut.peek().litValue
      // Cycle 0 has no earlier enabled read, so its sync value is not shown.
      val s = if (cycle == 0) "--" else dut.io.syncOut.peek().litValue.toString
      println(s"cycle=$cycle raddr=$a mem=$m syncmem=$s")
      dut.clock.step()
    }
  }
}
