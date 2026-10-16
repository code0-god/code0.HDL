import chisel3._

// Elaboration-time parameters, checked before any hardware exists.
case class AccConfig(width: Int, withCarry: Boolean) {
  require(width >= 2, s"width must be at least 2, got $width")
}

class Accumulator(cfg: AccConfig) extends Module {
  val io = IO(new Bundle {
    val in  = Input(UInt(cfg.width.W))
    val sum = Output(UInt(cfg.width.W))
  })
  // The carry port exists only when the configuration asks for it.
  val carry = if (cfg.withCarry) Some(IO(Output(Bool()))) else None

  val acc = RegInit(0.U(cfg.width.W))
  // +& keeps the carry bit; the register keeps only the low bits.
  val next = acc +& io.in
  acc := next(cfg.width - 1, 0)
  io.sum := acc
  carry.foreach(_ := next(cfg.width))
}
