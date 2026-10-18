import chisel3._
import chisel3.util._
import chiseltest._
import chiseltest.RawTester.test

class SelectOp extends Module {
  val io = IO(new Bundle {
    val sel = Input(UInt(2.W))
    val a   = Input(UInt(4.W))
    val b   = Input(UInt(4.W))
    val y   = Output(UInt(4.W))
  })

  io.y := MuxLookup(io.sel, 0.U)(Seq(
    0.U -> (io.a & io.b),
    1.U -> (io.a | io.b),
    2.U -> (io.a ^ io.b),
    3.U -> ~(io.a | io.b)
  ))
}

object Main extends App {
  def bin4(v: BigInt): String = v.toInt.toBinaryString.reverse.padTo(4, '0').reverse

  test(new SelectOp) { dut =>
    for ((a, b) <- Seq((0xc, 0xa), (0x3, 0x5), (0xf, 0x0))) {
      dut.io.a.poke(a.U)
      dut.io.b.poke(b.U)
      for (sel <- 0 until 4) {
        dut.io.sel.poke(sel.U)
        println(s"a=${bin4(a)} b=${bin4(b)} sel=$sel y=${bin4(dut.io.y.peek().litValue)}")
      }
    }
  }
}
