import chisel3._
import chisel3.util.log2Ceil

class Blinker(n: Int) extends Module {
  val io = IO(new Bundle {
    val count = Output(UInt(4.W))
    val pulse = Output(Bool())
    val wave  = Output(Bool())
  })

  // Counts 0 to max, then wraps back to 0.
  def wrapCounter(max: Int): UInt = {
    val x = RegInit(0.U(log2Ceil(max + 1).W))
    x := Mux(x === max.U, 0.U, x + 1.U)
    x
  }

  // Flips its state in every cycle where p is true.
  def toggle(p: Bool): Bool = {
    val x = RegInit(false.B)
    x := Mux(p, !x, x)
    x
  }

  val count = wrapCounter(n - 1)
  val pulse = count === 0.U
  io.count := count
  io.pulse := pulse
  io.wave  := toggle(pulse)
}
