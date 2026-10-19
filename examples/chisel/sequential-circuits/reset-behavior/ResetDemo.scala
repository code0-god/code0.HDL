import chisel3._

class ResetDemo extends Module {
  val io = IO(new Bundle {
    val en       = Input(Bool())
    val in       = Input(UInt(4.W))
    val withInit = Output(UInt(4.W))
    val noInit   = Output(UInt(4.W))
    val next     = Output(UInt(4.W))
    val nextInit = Output(UInt(4.W))
  })

  // Reset loads 5 into this register.
  val withInit = RegInit(5.U(4.W))
  // No reset value: reset does not touch this register.
  val noInit = Reg(UInt(4.W))
  when(io.en) {
    withInit := io.in
    noInit   := io.in
  }

  io.withInit := withInit
  io.noInit   := noInit
  io.next     := RegNext(io.in)
  io.nextInit := RegNext(io.in, 0.U(4.W))
}
