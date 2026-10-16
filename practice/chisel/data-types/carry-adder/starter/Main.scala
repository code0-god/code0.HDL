import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class CarryAdder extends Module {
  val io = IO(new Bundle {
    val a   = Input(UInt(4.W))
    val b   = Input(UInt(4.W))
    val sum = Output(UInt(5.W))
  })

  // TODO: keep the carry in the 5-bit sum.
  io.sum := io.a + io.b
}

object Main extends App {
  test(new CarryAdder) { dut =>
    for ((a, b) <- Seq((3, 4), (9, 8), (15, 15))) {
      dut.io.a.poke(a.U)
      dut.io.b.poke(b.U)
      println(s"$a + $b = ${dut.io.sum.peek().litValue}")
    }
  }
}
