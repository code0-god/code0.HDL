import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Sort2 extends Module {
  val io = IO(new Bundle {
    val a  = Input(UInt(8.W))
    val b  = Input(UInt(8.W))
    val lo = Output(UInt(8.W))
    val hi = Output(UInt(8.W))
  })

  val swap = io.a > io.b
  io.lo := Mux(swap, io.b, io.a)
  io.hi := Mux(swap, io.a, io.b)
}

class Sort3 extends Module {
  val io = IO(new Bundle {
    val in  = Input(Vec(3, UInt(8.W)))
    val min = Output(UInt(8.W))
    val mid = Output(UInt(8.W))
    val max = Output(UInt(8.W))
  })

  val first = Module(new Sort2)
  first.io.a := io.in(0)
  first.io.b := io.in(1)

  val second = Module(new Sort2)
  second.io.a := first.io.hi
  second.io.b := io.in(2)

  val third = Module(new Sort2)
  third.io.a := first.io.lo
  third.io.b := second.io.lo

  io.min := third.io.lo
  io.mid := third.io.hi
  io.max := second.io.hi
}

object Main extends App {
  test(new Sort3) { dut =>
    for (in <- Seq(Seq(3, 1, 2), Seq(2, 3, 1), Seq(9, 9, 4), Seq(200, 7, 100))) {
      for (i <- 0 until 3) dut.io.in(i).poke(in(i).U)
      val out = Seq(dut.io.min, dut.io.mid, dut.io.max).map(_.peek().litValue)
      println(s"in=${in.mkString(",")} sorted=${out.mkString(",")}")
    }
  }
}
