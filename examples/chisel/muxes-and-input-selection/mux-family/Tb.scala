import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Select) { dut =>
    for (sel <- 0 until 4) {
      dut.io.sel.poke(sel.U)
      val outs = Seq("nested" -> dut.io.nested, "case" -> dut.io.muxCase, "lookup" -> dut.io.muxLookup,
        "onehot" -> dut.io.oneHot, "priority" -> dut.io.priority)
      println(s"sel=$sel " + outs.map { case (name, port) => s"$name=${port.peek().litValue}" }.mkString(" "))
    }
  }
}
