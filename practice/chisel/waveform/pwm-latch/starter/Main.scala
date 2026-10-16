import chisel3._
import chiseltest._
import chiseltest.RawTester.test
import chiseltest.simulator.WriteVcdAnnotation
import java.nio.file.{Files, Paths, StandardCopyOption}

class PwmLatch extends Module {
  val io = IO(new Bundle {
    val duty = Input(UInt(4.W))
    val pwm  = Output(Bool())
  })

  // count runs 0 to 7 and wraps, so one PWM period is eight cycles.
  val count = RegInit(0.U(3.W))
  count := count + 1.U
  val last = count === 7.U

  // level is the duty the current period uses.
  val level = RegInit(0.U(4.W))
  // TODO: load level from io.duty at the edge that ends a period, and at no other edge.
  io.pwm := count < level
}

object Main extends App {
  test(new PwmLatch, Seq(WriteVcdAnnotation), "tb") { dut =>
    dut.io.duty.poke(3.U)
    for (period <- 1 to 4) {
      var high = 0
      for (c <- 0 until 8) {
        // The duty changes in the middle of period 3.
        if (period == 3 && c == 4) dut.io.duty.poke(6.U)
        if (dut.io.pwm.peek().litToBoolean) high += 1
        dut.clock.step()
      }
      println(s"PERIOD $period high=$high")
    }
  }

  val vcd = Paths.get("test_run_dir", "tb", "PwmLatch.vcd")
  if (!Files.exists(vcd)) throw new RuntimeException(s"VCD not found: $vcd")
  Files.copy(vcd, Paths.get("dump.vcd"), StandardCopyOption.REPLACE_EXISTING)
  println(s"COPIED $vcd to dump.vcd")
}
