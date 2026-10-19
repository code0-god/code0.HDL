import chisel3._

class Waiter extends Module {
  val io = IO(new Bundle {
    val start = Input(Bool())
    val done  = Output(Bool())
  })
  val count = RegInit(0.U(8.W))
  // The count advances only while start is held high.
  when (io.start) {
    count := count + 1.U
  }
  io.done := count === 10.U
}
