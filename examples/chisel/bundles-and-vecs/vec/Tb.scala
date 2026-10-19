import chisel3._
import chiseltest._
import chiseltest.RawTester.test


object Main extends App {
  test(new VecPick) { dut =>
    for ((v, i) <- Seq(0x11, 0x22, 0x33, 0x44).zipWithIndex) {
      dut.io.table(i).poke(v.U)
    }
    for (sel <- 0 until 4) {
      dut.io.sel.poke(sel.U)
      val picked = dut.io.picked.peek().litValue
      val mask = dut.io.mask.peek().litValue
      println(f"SELECT sel=$sel picked=$picked%02x mask=$mask%02x")
    }
    println(f"FIXED third=${dut.io.third.peek().litValue}%02x packed=${dut.io.packed.peek().litValue}%08x")
  }
}
