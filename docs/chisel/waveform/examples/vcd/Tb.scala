import chisel3._
import chiseltest._
import chiseltest.RawTester.test
import chiseltest.simulator.WriteVcdAnnotation
import java.nio.file.{Files, Paths, StandardCopyOption}

object Main extends App {
  // The third argument fixes the directory: test_run_dir/tb/.
  test(new Blinker, Seq(WriteVcdAnnotation), "tb") { dut =>
    dut.io.en.poke(true.B)
    for (cycle <- 1 to 8) {
      dut.clock.step()
      println(s"CYCLE $cycle count=${dut.io.count.peek().litValue} led=${dut.io.led.peek().litValue}")
    }
    dut.io.en.poke(false.B)
    dut.clock.step(2)
  }

  // The VCD is named after the top module; copy it where the lab looks.
  val vcd = Paths.get("test_run_dir", "tb", "Blinker.vcd")
  if (!Files.exists(vcd)) throw new RuntimeException(s"VCD not found: $vcd")
  Files.copy(vcd, Paths.get("dump.vcd"), StandardCopyOption.REPLACE_EXISTING)
  println(s"COPIED $vcd to dump.vcd")
}
