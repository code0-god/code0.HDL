import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Gains extends Module {
  val io = IO(new Bundle {
    val in   = Input(UInt(8.W))
    val x4p3 = Output(UInt(8.W))
    val x2p1 = Output(UInt(8.W))
  })

  // Builds in * 2^doublings + bias as a chain of adders.
  def gain(in: UInt, doublings: Int, bias: Int): UInt = {
    var x: UInt = in
    for (i <- 1 to doublings) {
      println(s"ELABORATE gain($doublings, $bias) doubling $i")
      x = x + x
    }
    println(s"ELABORATE gain($doublings, $bias) bias")
    x + bias.U
  }

  io.x4p3 := gain(io.in, 2, 3)
  io.x2p1 := gain(io.in, 1, 1)
}

object Main extends App {
  test(new Gains) { dut =>
    for (value <- Seq(0, 1, 5, 20)) {
      dut.io.in.poke(value.U)
      println(s"SIMULATE in=$value x4p3=${dut.io.x4p3.peek().litValue} x2p1=${dut.io.x2p1.peek().litValue}")
    }
  }
}
