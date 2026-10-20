import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new ShiftArith) { dut =>
    def set(x: Int, y: Int, n: Int): Unit = {
      dut.io.x.poke(x.U)
      dut.io.y.poke(y.U)
      dut.io.n.poke(n.U)
    }
    def v(p: Data) = p.peek().litValue

    set(0xc5, 3, 2)
    println(s"SIMULATE shift x=197 n=2 x<<3=${v(dut.io.shlConst)} x>>3=${v(dut.io.shrConst)} " +
      s"x<<n=${v(dut.io.shlDyn)} x>>n=${v(dut.io.shrDyn)}")
    println(s"SIMULATE sint x.asSInt=-59 n=2 s>>2=${v(dut.io.sraConst)} s>>n=${v(dut.io.sraDyn)}")
    println(s"SIMULATE divide x=197 y=3 x/y=${v(dut.io.quot)} x%y=${v(dut.io.rem)} " +
      s"x/4=${v(dut.io.quarter)} x>>n=${v(dut.io.shrDyn)}")

    set(200, 100, 0)
    println(s"SIMULATE add x=200 y=100 x+y=${v(dut.io.sum)} x+&y=${v(dut.io.sumWide)} x*y=${v(dut.io.prod)}")

    set(0, 1, 0)
    println(s"SIMULATE sub x=0 y=1 x-y=${v(dut.io.diff)} x-&y=${v(dut.io.diffWide)}")

    set(0xf8, 0x0f, 0)
    println(s"SIMULATE compare x=f8 y=0f x<y=${v(dut.io.ltU)} x.asSInt<y.asSInt=${v(dut.io.ltS)}")
  }
}
