import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class PulseStretch extends Module {
  val io = IO(new Bundle {
    val trig = Input(Bool())
    val out  = Output(Bool())
  })

  // count is the number of cycles out still has to stay high.
  val count = RegInit(0.U(2.W))
  when (io.trig) {
    count := 3.U
  } .elsewhen (count =/= 0.U) {
    count := count - 1.U
  }
  io.out := count =/= 0.U
}

object Main extends App {
  try {
    test(new PulseStretch) { dut =>
      dut.io.out.expect(false.B, "idle after reset")
      dut.io.trig.poke(true.B)
      dut.io.out.expect(false.B, "trig has not met a clock edge yet")
      dut.clock.step()
      dut.io.trig.poke(false.B)
      for (k <- 1 to 3) {
        dut.io.out.expect(true.B, s"single pulse, high cycle $k of 3")
        dut.clock.step()
      }
      dut.io.out.expect(false.B, "single pulse ends after 3 cycles")
      println("PASS single pulse")

      dut.io.trig.poke(true.B)
      dut.clock.step()
      dut.io.trig.poke(false.B)
      dut.clock.step()
      // Trigger again while the pulse is still high.
      dut.io.trig.poke(true.B)
      dut.clock.step()
      dut.io.trig.poke(false.B)
      for (k <- 1 to 3) {
        dut.io.out.expect(true.B, s"retrigger, high cycle $k of 3")
        dut.clock.step()
      }
      dut.io.out.expect(false.B, "retriggered pulse ends after 3 cycles")
      println("PASS retrigger")
    }
  } catch {
    case e: FailedExpectException => println(s"FAILED ${e.getMessage}")
  }
}
