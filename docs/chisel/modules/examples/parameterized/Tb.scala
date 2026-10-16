import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  // List the module definitions the generator produced.
  val chirrtl = circt.stage.ChiselStage.emitCHIRRTL(new Top)
  val ModuleLine = """\s*(?:public )?module (\w+) :.*""".r
  for (ModuleLine(name) <- chirrtl.split("\n")) println(s"MODULE $name")

  test(new Top) { dut =>
    for ((a, b) <- Seq((3, 4), (9, 8), (200, 100))) {
      dut.io.a.poke(a.U)
      dut.io.b.poke(b.U)
      val n = dut.io.narrow.peek().litValue
      val w = dut.io.wide.peek().litValue
      println(s"SIMULATE a=$a b=$b narrow=$n wide=$w")
    }
  }
}
