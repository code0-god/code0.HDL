import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Scratchpad extends Module {
  val io = IO(new Bundle {
    val wen    = Input(Bool())
    val waddr  = Input(UInt(4.W))
    val wdata  = Input(UInt(8.W))
    val ren    = Input(Bool())
    val raddr  = Input(UInt(4.W))
    val rdata  = Output(UInt(8.W))
    val rvalid = Output(Bool())
  })

  val mem = SyncReadMem(16, UInt(8.W))
  when(io.wen) {
    mem.write(io.waddr, io.wdata)
  }
  io.rdata := mem.read(io.raddr, io.ren)

  // TODO: raise rvalid in the cycle where rdata holds the requested word.
  io.rvalid := io.ren
}

object Main extends App {
  test(new Scratchpad) { dut =>
    // Write 11, 22, 33, 44 into addresses 0 to 3.
    dut.io.wen.poke(true.B)
    for (a <- 0 until 4) {
      dut.io.waddr.poke(a.U)
      dut.io.wdata.poke(((a + 1) * 11).U)
      dut.clock.step()
    }
    dut.io.wen.poke(false.B)

    // Each entry is (ren, raddr). The consumer reads rdata only when rvalid is high.
    val requests = Seq((true, 2), (false, 0), (true, 0), (true, 3), (false, 1), (false, 1))
    for (((ren, a), cycle) <- requests.zipWithIndex) {
      dut.io.ren.poke(ren.B)
      dut.io.raddr.poke(a.U)
      val valid = dut.io.rvalid.peek().litToBoolean
      val data  = if (valid) dut.io.rdata.peek().litValue.toString else "-"
      println(s"cycle=$cycle ren=${ren.B.litValue} raddr=$a rvalid=${valid.B.litValue} rdata=$data")
      dut.clock.step()
    }
  }
}
