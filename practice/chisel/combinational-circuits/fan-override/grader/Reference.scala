import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class FanControl extends Module {
  val io = IO(new Bundle {
    val temp  = Input(UInt(8.W))
    val fault = Input(Bool())
    val speed = Output(UInt(2.W))
  })

  when (io.temp >= 80.U) {
    io.speed := 2.U
  } .elsewhen (io.temp >= 50.U) {
    io.speed := 1.U
  } .otherwise {
    io.speed := 0.U
  }

  when (io.fault) {
    io.speed := 3.U
  }
}

object Main extends App {
  test(new FanControl) { dut =>
    for ((temp, fault) <- Seq((30, false), (65, false), (90, false), (30, true))) {
      dut.io.temp.poke(temp.U)
      dut.io.fault.poke(fault.B)
      println(s"temp=$temp fault=$fault speed=${dut.io.speed.peek().litValue}")
    }
  }
}
