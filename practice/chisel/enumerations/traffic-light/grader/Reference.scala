import chisel3._
import chisel3.util._
import chiseltest._
import chiseltest.RawTester.test

object Light extends ChiselEnum {
  val sRed, sGreen, sYellow = Value
}

class TrafficLight extends Module {
  val io = IO(new Bundle {
    val tick  = Input(Bool())
    val light = Output(Light())
    val stop  = Output(Bool())
  })
  val state = RegInit(Light.sRed)

  switch(state) {
    is(Light.sRed) {
      when(io.tick) { state := Light.sGreen }
    }
    is(Light.sGreen) {
      when(io.tick) { state := Light.sYellow }
    }
    is(Light.sYellow) {
      when(io.tick) { state := Light.sRed }
    }
  }

  io.light := state
  io.stop  := state.isOneOf(Light.sRed, Light.sYellow)
}

object Main extends App {
  println(s"ENCODING ${Light.all.mkString(" ")} width=${Light.getWidth}")
  test(new TrafficLight) { dut =>
    for (cycle <- 0 until 8) {
      // tick is high on every other cycle.
      dut.io.tick.poke((cycle % 2 == 0).B)
      println(s"cycle=$cycle tick=${cycle % 2 == 0} light=${dut.io.light.peek()} stop=${dut.io.stop.peek().litValue}")
      dut.clock.step()
    }
  }
}
