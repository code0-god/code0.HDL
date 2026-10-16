import chisel3._
import chisel3.util._
import chiseltest._
import chiseltest.RawTester.test

class Valve extends Module {
  val io = IO(new Bundle {
    val in   = Flipped(Decoupled(UInt(8.W)))
    val out  = Decoupled(UInt(8.W))
    val open = Input(Bool())
  })

  // While open is low, nothing passes in either direction.
  io.out.bits  := io.in.bits
  io.out.valid := io.in.valid && io.open

  // TODO: tell the producer in which cycles its value is taken.
  io.in.ready := false.B
}

object Main extends App {
  test(new Valve) { dut =>
    // The testbench is both ends: a producer offering 1, 2, 3, ... and a consumer.
    var next = 1
    val openPattern  = Seq(1, 1, 0, 1, 1, 1, 0, 1)
    val readyPattern = Seq(1, 0, 1, 1, 1, 0, 1, 1)
    for (cycle <- 0 until openPattern.length) {
      dut.io.open.poke((openPattern(cycle) == 1).B)
      dut.io.out.ready.poke((readyPattern(cycle) == 1).B)
      dut.io.in.valid.poke(true.B)
      dut.io.in.bits.poke(next.U)
      val sent = dut.io.in.ready.peek().litToBoolean
      val got  = dut.io.out.valid.peek().litToBoolean && readyPattern(cycle) == 1
      val gotText = if (got) dut.io.out.bits.peek().litValue.toString else "-"
      println(s"cycle=$cycle open=${openPattern(cycle)} ready=${readyPattern(cycle)} offer=$next sent=${sent.B.litValue} got=$gotText")
      if (sent) next += 1
      dut.clock.step()
    }
  }
}
