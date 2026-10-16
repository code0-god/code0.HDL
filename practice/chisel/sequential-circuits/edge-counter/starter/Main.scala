import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class EdgeCounter extends Module {
  val io = IO(new Bundle {
    val in    = Input(Bool())
    val rise  = Output(Bool())
    val count = Output(UInt(8.W))
  })

  // TODO: make rise true only in the first cycle of each high stretch.
  val rise = io.in

  // count adds one for every rising edge and wraps after 255.
  val count = RegInit(0.U(8.W))
  when(rise) {
    count := count + 1.U
  }
  io.rise  := rise
  io.count := count
}

object Main extends App {
  test(new EdgeCounter) { dut =>
    val pattern = Seq(1, 1, 0, 1, 1, 1, 0, 0, 1, 0)
    for ((v, cycle) <- pattern.zipWithIndex) {
      dut.io.in.poke((v == 1).B)
      val r = dut.io.rise.peek().litValue
      val c = dut.io.count.peek().litValue
      println(s"cycle=$cycle in=$v rise=$r count=$c")
      dut.clock.step()
    }
  }
}
