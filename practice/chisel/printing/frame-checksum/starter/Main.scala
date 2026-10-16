import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class FrameSum extends Module {
  val io = IO(new Bundle {
    val valid = Input(Bool())
    val start = Input(Bool())
    val data  = Input(UInt(8.W))
    val sum   = Output(UInt(8.W))
  })

  // sum adds every valid byte; a valid byte marked start begins a new frame.
  val sum = RegInit(0.U(8.W))
  when (io.start) {
    sum := 0.U
  }
  when (io.valid) {
    sum := sum + io.data
  }
  io.sum := sum
}

// The same hardware plus a trace of every valid byte, showing the sum held
// before the edge.
class TracedFrameSum extends FrameSum {
  val cycle = RegInit(0.U(8.W))
  cycle := cycle + 1.U
  when (io.valid) {
    printf(cf"[$cycle%d] start=${io.start} data=${io.data}%d sum=$sum%d\n")
  }
}

object Main extends App {
  test(new TracedFrameSum) { dut =>
    def byte(data: Int, start: Boolean): Unit = {
      dut.io.valid.poke(true.B)
      dut.io.start.poke(start.B)
      dut.io.data.poke(data.U)
      dut.clock.step()
    }
    def bubble(start: Boolean): Unit = {
      dut.io.valid.poke(false.B)
      dut.io.start.poke(start.B)
      dut.clock.step()
    }

    byte(10, true); byte(20, false); byte(30, false)
    println(s"FRAME 1 sum=${dut.io.sum.peek().litValue}")
    bubble(false)
    byte(5, true); byte(6, false)
    println(s"FRAME 2 sum=${dut.io.sum.peek().litValue}")
    bubble(false)
    // start stays high through a bubble inside frame 3.
    byte(100, true); bubble(true); byte(200, false)
    println(s"FRAME 3 sum=${dut.io.sum.peek().litValue}")
  }
}
