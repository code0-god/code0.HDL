import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class ByteSwap extends Module {
  val io = IO(new Bundle {
    val word    = Input(UInt(32.W))
    val swapped = Output(UInt(32.W))
  })

  val bytes = io.word.asTypeOf(Vec(4, UInt(8.W)))

  // TODO: pack the bytes back so that byte 0 becomes the most significant byte.
  io.swapped := bytes.asUInt
}

object Main extends App {
  test(new ByteSwap) { dut =>
    for (word <- Seq(0x11223344L, 0x000000ffL, 0xdeadbeefL)) {
      dut.io.word.poke(word.U)
      val swapped = dut.io.swapped.peek().litValue.toLong
      println(f"word=$word%08x swapped=$swapped%08x")
    }
  }
}
