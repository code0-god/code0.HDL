import chisel3._

class Edge extends Module {
  val io = IO(new Bundle {
    val in      = Input(Bool())
    val delayed = Output(Bool())
    val rise    = Output(Bool())
  })
  // last holds the previous cycle's input; false.B is its reset value.
  val last = RegNext(io.in, false.B)
  io.delayed := last
  // High only when in is 1 now and was 0 last cycle.
  io.rise := io.in && !last
}
