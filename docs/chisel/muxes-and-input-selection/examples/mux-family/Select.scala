import chisel3._
import chisel3.util._

class Select extends Module {
  val io = IO(new Bundle {
    val sel       = Input(UInt(2.W))
    val nested    = Output(UInt(8.W))
    val muxCase   = Output(UInt(8.W))
    val muxLookup = Output(UInt(8.W))
    val oneHot    = Output(UInt(8.W))
    val priority  = Output(UInt(8.W))
  })
  val values = Seq(11.U, 22.U, 33.U, 44.U)
  // One Bool per input; exactly one is true for any sel.
  val hit = Seq.tabulate(4)(i => io.sel === i.U)

  io.nested    := Mux(hit(0), values(0), Mux(hit(1), values(1), Mux(hit(2), values(2), values(3))))
  io.muxCase   := MuxCase(values(3), Seq(hit(0) -> values(0), hit(1) -> values(1), hit(2) -> values(2)))
  // MuxLookup compares sel with each key; a sel with no key takes the default.
  io.muxLookup := MuxLookup(io.sel, values(3))(Seq(0.U -> values(0), 1.U -> values(1), 2.U -> values(2)))
  io.oneHot    := Mux1H(hit, values)
  io.priority  := PriorityMux(hit, values)
}
