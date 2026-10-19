import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  println(s"FIELDS ${(new ParityLink).elements.keys.mkString(",")}")
  test(new Chain) { dut =>
    for ((value, parity) <- Seq((5, false), (5, true), (254, true))) {
      dut.io.in.data.poke(value.U)
      dut.io.in.parity.poke(parity.B)
      dut.io.in.valid.poke(true.B)
      val out = dut.io.out
      println(s"CHAIN in=$value parity=${parity.B.litValue} -> out=${out.data.peek().litValue} parity=${out.parity.peek().litValue} valid=${out.valid.peek().litValue}")
    }
  }
}
