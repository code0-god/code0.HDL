import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class SignedOffset extends Module {
  val io = IO(new Bundle {
    val base  = Input(UInt(8.W))
    val delta = Input(SInt(4.W))
    val addr  = Output(UInt(8.W))
  })

  io.addr := (io.base.asSInt + io.delta).asUInt
}

object Main extends App {
  test(new SignedOffset) { dut =>
    for ((base, delta) <- Seq((100, 3), (100, -1), (100, -8), (250, 7))) {
      dut.io.base.poke(base.U)
      dut.io.delta.poke(delta.S)
      println(s"$base + ($delta) = ${dut.io.addr.peek().litValue}")
    }
  }
}
