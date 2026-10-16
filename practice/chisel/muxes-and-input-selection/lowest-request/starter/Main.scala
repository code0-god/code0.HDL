import chisel3._
import chisel3.util._
import chiseltest._
import chiseltest.RawTester.test

class LowestRequest extends Module {
  val io = IO(new Bundle {
    val req  = Input(UInt(4.W))
    val data = Input(Vec(4, UInt(8.W)))
    val out  = Output(UInt(8.W))
  })
  // Bit i of req is requester i.
  val req = io.req.asBools

  // TODO: pass the lowest-numbered requester's data, and 0 when nobody requests.
  io.out := 0.U
}

object Main extends App {
  test(new LowestRequest) { dut =>
    for (i <- 0 until 4) dut.io.data(i).poke((11 * (i + 1)).U)
    for (req <- Seq(0x4, 0x6, 0xa, 0x8, 0x0)) {
      dut.io.req.poke(req.U)
      val req4 = req.toBinaryString.reverse.padTo(4, '0').reverse
      println(s"req=$req4 out=${dut.io.out.peek().litValue}")
    }
  }
}
