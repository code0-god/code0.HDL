import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Mux4) { dut =>
    // Distinct inputs make every routing mistake visible.
    val data = Seq(3, 5, 9, 12)
    for ((v, i) <- data.zipWithIndex) dut.io.in(i).poke(v.U)
    for (sel <- 0 until 4) {
      dut.io.sel.poke(sel.U)
      dut.io.out.expect(data(sel).U)
      println(s"SIMULATE sel=$sel out=${dut.io.out.peek().litValue}")
    }
    println("CHECK all 4 selections matched")
  }
}
