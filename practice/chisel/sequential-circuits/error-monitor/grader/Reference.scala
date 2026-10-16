import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class ErrorMonitor extends Module {
  val io = IO(new Bundle {
    val err    = Input(Bool())
    val seen   = Output(Bool())
    val errors = Output(UInt(4.W))
  })

  // seen turns on at the first error and stays on until the next reset.
  val seen = RegInit(false.B)
  when(io.err) {
    seen := true.B
  }

  // errors counts error cycles and wraps after 15.
  val errors = RegInit(0.U(4.W))
  when(io.err) {
    errors := errors + 1.U
  }

  io.seen   := seen
  io.errors := errors
}

object Main extends App {
  test(new ErrorMonitor) { dut =>
    def show(phase: String): Unit =
      println(s"$phase seen=${dut.io.seen.peek().litValue} errors=${dut.io.errors.peek().litValue}")

    show("start")
    // Two error cycles, then a quiet cycle.
    dut.io.err.poke(true.B)
    dut.clock.step(2)
    dut.io.err.poke(false.B)
    dut.clock.step()
    show("after-errors")

    // Reset for one edge, then run quietly.
    dut.reset.poke(true.B)
    dut.clock.step()
    dut.reset.poke(false.B)
    show("after-reset")
    dut.clock.step()
    show("quiet")

    dut.io.err.poke(true.B)
    dut.clock.step()
    dut.io.err.poke(false.B)
    show("new-error")
  }
}
