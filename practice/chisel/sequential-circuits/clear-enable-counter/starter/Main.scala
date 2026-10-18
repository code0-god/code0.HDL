import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class ClearEnableCounter extends Module {
  val io = IO(new Bundle {
    val clear  = Input(Bool())
    val enable = Input(Bool())
    val q      = Output(UInt(4.W))
  })

  val q = RegInit(0.U(4.W))

  // TODO: at every rising edge, clear makes q 0; otherwise enable adds one and wraps after 15; otherwise q holds.

  io.q := q
}

object Main extends App {
  test(new ClearEnableCounter) { dut =>
    def cycles(clear: Boolean, enable: Boolean, n: Int): Unit = {
      dut.io.clear.poke(clear.B)
      dut.io.enable.poke(enable.B)
      for (_ <- 0 until n) {
        println(s"clear=${if (clear) 1 else 0} enable=${if (enable) 1 else 0} q=${dut.io.q.peek().litValue}")
        dut.clock.step()
      }
    }
    cycles(clear = false, enable = true, 4)
    cycles(clear = false, enable = false, 2)
    cycles(clear = true, enable = true, 1)
    cycles(clear = false, enable = true, 2)
    println(s"final q=${dut.io.q.peek().litValue}")
  }
}
