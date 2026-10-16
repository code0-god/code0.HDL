import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class RegFile extends Module {
  val io = IO(new Bundle {
    val wen   = Input(Bool())
    val waddr = Input(UInt(3.W))
    val wdata = Input(UInt(8.W))
    val raddrA = Input(UInt(3.W))
    val raddrB = Input(UInt(3.W))
    val rdataA = Output(UInt(8.W))
    val rdataB = Output(UInt(8.W))
  })

  // Eight 8-bit registers with two read ports for an instruction's operands.
  val regs = SyncReadMem(8, UInt(8.W))
  when(io.wen) {
    regs.write(io.waddr, io.wdata)
  }
  io.rdataA := regs.read(io.raddrA)
  io.rdataB := regs.read(io.raddrB)
}

object Main extends App {
  test(new RegFile) { dut =>
    // Register r holds 10 * r + 1.
    dut.io.wen.poke(true.B)
    for (r <- 0 until 8) {
      dut.io.waddr.poke(r.U)
      dut.io.wdata.poke((10 * r + 1).U)
      dut.clock.step()
    }
    dut.io.wen.poke(false.B)

    // One instruction per cycle; each names two source registers.
    val operands = Seq((3, 5), (0, 7), (2, 2), (6, 1), (6, 1))
    for (((a, b), cycle) <- operands.zipWithIndex) {
      dut.io.raddrA.poke(a.U)
      dut.io.raddrB.poke(b.U)
      val x = dut.io.rdataA.peek().litValue
      val y = dut.io.rdataB.peek().litValue
      println(s"cycle=$cycle rs1=$a rs2=$b rdataA=$x rdataB=$y")
      dut.clock.step()
    }
  }
}
