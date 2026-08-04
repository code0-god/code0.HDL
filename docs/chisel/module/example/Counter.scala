import chisel3._

class Counter extends Module {
  val io = IO(new Bundle {
    val value = Output(UInt(8.W))
  })

  val count = RegInit(0.U(8.W))   // register, resets to 0
  count := count + 1.U            // increments every clock cycle
  io.value := count               // expose current value
}
