import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Pixel extends Bundle {
  val r = UInt(8.W)
  val g = UInt(8.W)
  val b = UInt(8.W)
}

class Hold[T <: Data](gen: T) extends Module {
  val io = IO(new Bundle {
    val en  = Input(Bool())
    val in  = Input(gen)
    val out = Output(gen)
  })
  // TODO: show the value captured at the last clock edge where en was high.
  io.out := io.in
}

// The same generator, fixed to a Pixel payload.
class PixelHold extends Hold(new Pixel)

object Main extends App {
  test(new Hold(UInt(8.W))) { dut =>
    for ((en, in) <- Seq((true, 7), (false, 8), (false, 9), (true, 10), (false, 11))) {
      dut.io.en.poke(en.B)
      dut.io.in.poke(in.U)
      dut.clock.step()
      println(s"HOLD UInt en=$en in=$in out=${dut.io.out.peek().litValue}")
    }
  }
  test(new PixelHold) { dut =>
    for ((en, v) <- Seq((true, 1), (false, 2), (true, 3))) {
      dut.io.en.poke(en.B)
      dut.io.in.r.poke(v.U)
      dut.io.in.g.poke((v * 10).U)
      dut.io.in.b.poke((v * 50).U)
      dut.clock.step()
      val o = dut.io.out
      println(s"HOLD Pixel en=$en in=$v out=${o.r.peek().litValue},${o.g.peek().litValue},${o.b.peek().litValue}")
    }
  }
}
