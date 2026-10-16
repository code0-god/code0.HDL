import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  println(s"OPCODE width=${Opcode.getWidth} values=${Opcode.all.map(_.litValue).mkString(",")}")
  test(new Decode) { dut =>
    for (raw <- Seq(0x03, 0x13, 0x23, 0x05)) {
      dut.io.raw.poke(raw.U)
      println(f"raw=0x$raw%02x valid=${dut.io.valid.peek().litValue} bits=0x${dut.io.bits.peek().litValue}%02x memory=${dut.io.memory.peek().litValue}")
    }
  }
}
