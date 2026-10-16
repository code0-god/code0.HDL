import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Pick) { dut =>
    for (req <- Seq(0x4, 0x6, 0xa, 0x0)) {
      dut.io.req.poke(req.U)
      val req4 = req.toBinaryString.reverse.padTo(4, '0').reverse
      println(s"req=$req4 low=${dut.io.lowFirst.peek().litValue} high=${dut.io.highFirst.peek().litValue} onehot=${dut.io.oneHot.peek().litValue}")
    }
  }
}
