import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Scalers extends Module {
  val io = IO(new Bundle {
    val in  = Input(UInt(8.W))
    val x10 = Output(UInt(8.W))
    val x7  = Output(UInt(8.W))
  })

  // Builds in * factor from adders only. This Scala code runs once per call,
  // while the circuit is being built.
  def scale(in: UInt, factor: Int): UInt = {
    println(s"ELABORATE scale factor=$factor")
    var term: UInt = in    // the node for in * 2^bit
    var total: UInt = 0.U  // the node for the sum built so far
    for (bit <- 0 until 8) {
      if (((factor >> bit) & 1) == 1) {
        total = total + term
      }
      term = term + term
    }
    total
  }

  io.x10 := scale(io.in, 10)
  io.x7  := scale(io.in, 7)
}

object Main extends App {
  test(new Scalers) { dut =>
    for (value <- Seq(1, 2, 3, 25, 30)) {
      dut.io.in.poke(value.U)
      println(s"SIMULATE in=$value x10=${dut.io.x10.peek().litValue} x7=${dut.io.x7.peek().litValue}")
    }
  }
}
