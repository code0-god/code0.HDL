import chisel3._
import chiseltest._
import chiseltest.RawTester.test
import chiseltest.simulator.WriteVcdAnnotation
import java.nio.file.{Files, Paths, StandardCopyOption}

class TickDivider extends Module {
  val io = IO(new Bundle {
    val en   = Input(Bool())
    val tick = Output(Bool())
  })

  // phase counts enabled cycles 0 to 4; tick marks every fifth enabled cycle.
  val phase = RegInit(0.U(3.W))
  val wrap = phase === 4.U
  when (io.en) {
    phase := Mux(wrap, 0.U, phase + 1.U)
  } .otherwise {
    phase := 0.U
  }
  io.tick := io.en && wrap
}

object Main extends App {
  test(new TickDivider, Seq(WriteVcdAnnotation), "tb") { dut =>
    // 7 enabled cycles, a 3-cycle pause, then 10 enabled cycles.
    val pattern = Seq.fill(7)(true) ++ Seq.fill(3)(false) ++ Seq.fill(10)(true)
    for ((en, i) <- pattern.zipWithIndex) {
      dut.io.en.poke(en.B)
      if (dut.io.tick.peek().litToBoolean) println(s"TICK in cycle ${i + 1}")
      dut.clock.step()
    }
    dut.io.en.poke(false.B)
    dut.clock.step(2)
  }

  val vcd = Paths.get("test_run_dir", "tb", "TickDivider.vcd")
  if (!Files.exists(vcd)) throw new RuntimeException(s"VCD not found: $vcd")
  Files.copy(vcd, Paths.get("dump.vcd"), StandardCopyOption.REPLACE_EXISTING)
  println(s"COPIED $vcd to dump.vcd")
}
