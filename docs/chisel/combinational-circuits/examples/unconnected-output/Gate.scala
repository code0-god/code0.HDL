import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Gate extends Module {
  val io = IO(new Bundle {
    val en  = Input(Bool())
    val in  = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })

  // Nothing drives out while en is low, so the circuit is incomplete.
  when (io.en) {
    io.out := io.in
  }
}

object Main extends App {
  test(new Gate) { dut =>
    dut.io.en.poke(true.B)
  }
}
