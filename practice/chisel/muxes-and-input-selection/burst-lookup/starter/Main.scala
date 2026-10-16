import chisel3._
import chisel3.util._
import chiseltest._
import chiseltest.RawTester.test

// Burst codes 0 to 4 encode 1, 2, 4, 8, and 16 beats; codes 5 to 7 are reserved.
class BurstBeats extends Module {
  val io = IO(new Bundle {
    val code  = Input(UInt(3.W))
    val beats = Output(UInt(5.W))
  })
  io.beats := MuxLookup(io.code, 0.U)(Seq(
    0.U -> 1.U,
    1.U -> 2.U,
    2.U -> 4.U,
    2.U -> 8.U,
    4.U -> 16.U
  ))
}

object Main extends App {
  test(new BurstBeats) { dut =>
    for (code <- 0 until 8) {
      dut.io.code.poke(code.U)
      println(s"code=$code beats=${dut.io.beats.peek().litValue}")
    }
  }
}
