import chisel3._

// A two-bit counter. It wraps at 3 because the register is two bits wide,
// not because anything here says so.
class Counter extends Module {
  val io = IO(new Bundle {
    val value = Output(UInt(2.W))
  })

  val count = RegInit(0.U(2.W))
  count := count + 1.U
  io.value := count
}
