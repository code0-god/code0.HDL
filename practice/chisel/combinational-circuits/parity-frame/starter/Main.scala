import chisel3._
import chisel3.util._
import chiseltest._
import chiseltest.RawTester.test

class ParityFrame extends Module {
  val io = IO(new Bundle {
    val data  = Input(UInt(7.W))
    val frame = Output(UInt(8.W))
  })

  // TODO: drive the frame with the parity bit above the seven data bits.
  io.frame := io.data
}

object Main extends App {
  test(new ParityFrame) { dut =>
    for (data <- Seq(0x00, 0x01, 0x03, 0x55, 0x7f)) {
      dut.io.data.poke(data.U)
      val frame = dut.io.frame.peek().litValue.toInt
      println(f"data=$data%02x frame=$frame%02x")
    }
  }
}
