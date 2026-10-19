import chisel3._

class MemCompare extends Module {
  val io = IO(new Bundle {
    val wen      = Input(Bool())
    val waddr    = Input(UInt(4.W))
    val wdata    = Input(UInt(8.W))
    val raddr    = Input(UInt(4.W))
    val asyncOut = Output(UInt(8.W))
    val syncOut  = Output(UInt(8.W))
  })

  // Same depth, same element type; only the read timing differs.
  val comb = Mem(16, UInt(8.W))
  val sync = SyncReadMem(16, UInt(8.W))
  when(io.wen) {
    comb.write(io.waddr, io.wdata)
    sync.write(io.waddr, io.wdata)
  }

  // Mem: data for raddr appears in the same cycle.
  io.asyncOut := comb.read(io.raddr)
  // SyncReadMem: raddr is captured at the edge; data appears next cycle.
  io.syncOut := sync.read(io.raddr, !io.wen)
}
