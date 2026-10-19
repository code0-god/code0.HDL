import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new Adder) { dut =>
    for ((a, b) <- Seq((100, 27), (200, 100), (0xab, 0x10))) {
      dut.io.a.poke(a.U)
      dut.io.b.poke(b.U)
      val plain  = dut.io.plain.peek().litValue
      val expand = dut.io.expand.peek().litValue
      val low    = dut.io.low.peek().litValue
      println(s"SIMULATE a=$a b=$b plain=$plain expand=$expand low=$low")
    }
  }
}
