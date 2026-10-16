import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Countdown extends Module {
  val io = IO(new Bundle {
    val load   = Input(Bool())
    val cycles = Input(UInt(8.W))
    val left   = Output(UInt(8.W))
    val done   = Output(Bool())
  })

  val count = RegInit(0.U(8.W))
  when (io.load) {
    count := io.cycles
  } .elsewhen (count =/= 0.U) {
    count := count - 1.U
  }
  io.left := count
  io.done := count === 0.U
}

object Main extends App {
  try {
    test(new Countdown) { dut =>
      dut.clock.setTimeout(20)
      dut.io.done.expect(true.B, "idle after reset")
      dut.io.cycles.poke(5.U)
      dut.io.load.poke(true.B)
      dut.clock.step()
      dut.io.load.poke(false.B)
      dut.io.left.expect(5.U, "value right after load")
      var waited = 0
      while (!dut.io.done.peek().litToBoolean) {
        dut.clock.step()
        waited += 1
        println(s"WAIT $waited left=${dut.io.left.peek().litValue}")
      }
      println(s"DONE after $waited cycles")
    }
  } catch {
    case e: TimeoutException => println(s"TIMEOUT ${e.getMessage}")
  }
}
