import chisel3._
import chisel3.util.log2Ceil
import chiseltest._
import chiseltest.RawTester.test

// One parameter set; derived values live here so every user agrees on them.
case class WrapConfig(limit: Int) {
  require(limit >= 1, s"limit must be at least 1, got $limit")
  val width = log2Ceil(limit + 1)
}

// Counts 0, 1, ..., limit while en is high, then wraps to 0.
class WrapCounter(cfg: WrapConfig) extends Module {
  val io = IO(new Bundle {
    val en      = Input(Bool())
    val count   = Output(UInt(cfg.width.W))
    val atLimit = Output(Bool())
  })
  val count = RegInit(0.U(cfg.width.W))
  when(io.en) {
    count := Mux(count === cfg.limit.U, 0.U, count + 1.U)
  }
  io.count   := count
  io.atLimit := count === cfg.limit.U
}

class CounterBank extends Module {
  val limits = Seq(5, 8, 16)
  val io = IO(new Bundle {
    val en      = Input(Bool())
    val counts  = Output(Vec(3, UInt(8.W)))
    val atLimit = Output(Vec(3, Bool()))
  })
  for ((limit, i) <- limits.zipWithIndex) {
    val counter = Module(new WrapCounter(WrapConfig(limit)))
    counter.io.en   := io.en
    io.counts(i)    := counter.io.count
    io.atLimit(i)   := counter.io.atLimit
  }
}

object Main extends App {
  test(new CounterBank) { dut =>
    dut.io.en.poke(true.B)
    for (cycle <- 0 until 11) {
      val counts = dut.io.counts.map(_.peek().litValue).mkString(",")
      val flags  = dut.io.atLimit.map(_.peek().litValue).mkString(",")
      println(s"cycle=$cycle counts=$counts atLimit=$flags")
      dut.clock.step()
    }
  }
}
