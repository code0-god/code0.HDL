import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Status extends Bundle {
  val valid   = Bool()
  val channel = UInt(3.W)
  val count   = UInt(12.W)
}

class StatusWord extends Module {
  val io = IO(new Bundle {
    val in   = Input(new Status)
    val word = Output(UInt(16.W))
    val raw  = Input(UInt(16.W))
    val out  = Output(new Status)
  })

  io.word := io.in.asUInt
  io.out  := io.raw.asTypeOf(new Status)
}

object Main extends App {
  test(new StatusWord) { dut =>
    dut.io.in.valid.poke(true.B)
    dut.io.in.channel.poke(5.U)
    dut.io.in.count.poke(0x123.U)
    dut.io.raw.poke(0xa00f.U)
    val word = dut.io.word.peek().litValue.toInt
    println(f"pack   valid=1 channel=5 count=123 -> word=$word%04x")
    val valid   = dut.io.out.valid.peek().litValue
    val channel = dut.io.out.channel.peek().litValue
    val count   = dut.io.out.count.peek().litValue.toInt
    println(f"unpack raw=a00f -> valid=$valid channel=$channel count=$count%03x")
  }
}
