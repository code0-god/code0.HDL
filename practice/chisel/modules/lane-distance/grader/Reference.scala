import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class AbsDiff extends Module {
  val io = IO(new Bundle {
    val a   = Input(UInt(8.W))
    val b   = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })

  println("ELABORATE AbsDiff")
  io.out := Mux(io.a > io.b, io.a - io.b, io.b - io.a)
}

class LaneDistance extends Module {
  val io = IO(new Bundle {
    val x = Input(Vec(4, UInt(8.W)))
    val y = Input(Vec(4, UInt(8.W)))
    val d = Output(Vec(4, UInt(8.W)))
  })

  for (i <- 0 until 4) {
    val unit = Module(new AbsDiff)
    unit.io.a := io.x(i)
    unit.io.b := io.y(i)
    io.d(i) := unit.io.out
  }
}

object Main extends App {
  test(new LaneDistance) { dut =>
    val xs = Seq(10, 50, 200, 7)
    val ys = Seq(3, 80, 200, 9)
    for (i <- 0 until 4) {
      dut.io.x(i).poke(xs(i).U)
      dut.io.y(i).poke(ys(i).U)
    }
    for (i <- 0 until 4)
      println(s"lane $i: |${xs(i)} - ${ys(i)}| = ${dut.io.d(i).peek().litValue}")
  }
}
