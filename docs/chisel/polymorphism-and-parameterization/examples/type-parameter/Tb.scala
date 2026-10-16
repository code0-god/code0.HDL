import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  // The same class, built for a plain 8-bit UInt.
  test(new Pick(UInt(8.W))) { dut =>
    dut.io.a.poke(17.U)
    dut.io.b.poke(99.U)
    for (sel <- Seq(0, 1)) {
      dut.io.sel.poke((sel == 1).B)
      println(s"PICK UInt sel=$sel out=${dut.io.out.peek().litValue}")
    }
  }

  // The same class again, now carrying a three-field Bundle.
  test(new Pick(new Pixel)) { dut =>
    dut.io.a.r.poke(1.U)
    dut.io.a.g.poke(2.U)
    dut.io.a.b.poke(3.U)
    dut.io.b.r.poke(10.U)
    dut.io.b.g.poke(20.U)
    dut.io.b.b.poke(30.U)
    for (sel <- Seq(0, 1)) {
      dut.io.sel.poke((sel == 1).B)
      val o = dut.io.out
      val packed = o.peek().asUInt.litValue.toString(16)
      println(s"PICK Pixel sel=$sel r=${o.r.peek().litValue} g=${o.g.peek().litValue} b=${o.b.peek().litValue} packed=0x$packed")
    }
  }
}
