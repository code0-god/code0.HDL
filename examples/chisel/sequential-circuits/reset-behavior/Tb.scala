import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new ResetDemo) { dut =>
    def show(phase: String): Unit = {
      val v = Seq(dut.io.withInit, dut.io.noInit, dut.io.next, dut.io.nextInit).map(_.peek().litValue)
      println(s"$phase withInit=${v(0)} noInit=${v(1)} next=${v(2)} nextInit=${v(3)}")
    }
    println(s"start withInit=${dut.io.withInit.peek().litValue}")

    // Load 9 into every register.
    dut.io.en.poke(true.B)
    dut.io.in.poke(9.U)
    dut.clock.step()
    show("loaded")

    // Hold reset for one edge while in changes to 6 and en is low.
    dut.io.en.poke(false.B)
    dut.io.in.poke(6.U)
    dut.reset.poke(true.B)
    show("reset-before-edge")
    dut.clock.step()
    show("reset-after-edge")

    dut.reset.poke(false.B)
    dut.clock.step()
    show("released")
  }
}
