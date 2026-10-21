import chisel3._
import chisel3.util._

class Pick extends Module {
  val io = IO(new Bundle {
    val req       = Input(UInt(4.W))
    val lowFirst  = Output(UInt(8.W))
    val highFirst = Output(UInt(8.W))
    val oneHot    = Output(UInt(8.W))
  })
  val values = Seq(11.U, 22.U, 33.U, 44.U)
  val req    = io.req.asBools

  // PriorityMux: the lowest-numbered true selector wins.
  io.lowFirst  := PriorityMux(req, values)
  // MuxCase: the first listed true condition wins, so list order is priority.
  io.highFirst := MuxCase(0.U, Seq(req(3) -> values(3), req(2) -> values(2), req(1) -> values(1), req(0) -> values(0)))
  // Mux1H requires exactly one true selector; zero or multiple selections are undefined.
  io.oneHot    := Mux1H(req, values)
}
