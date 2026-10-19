import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new Literals) { dut =>
    for (value <- Seq(5, -3, -8)) {
      dut.io.in.poke(value.S)
      val wide = dut.io.wide.peek().litValue
      val bits = dut.io.bits.peek().litValue
      val widebits = dut.io.widebits.peek().litValue
      println(s"SIMULATE in=$value wide=$wide bits=$bits widebits=$widebits")
    }
  }
}
