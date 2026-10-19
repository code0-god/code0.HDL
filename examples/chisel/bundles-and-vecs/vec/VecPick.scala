import chisel3._

class VecPick extends Module {
  val io = IO(new Bundle {
    val table  = Input(Vec(4, UInt(8.W)))
    val sel    = Input(UInt(2.W))
    val picked = Output(UInt(8.W))
    val mask   = Output(UInt(8.W))
    val third  = Output(UInt(8.W))
    val packed = Output(UInt(32.W))
  })

  // A hardware index builds a multiplexer over all four elements.
  io.picked := io.table(io.sel)
  // VecInit turns Scala-side constants into a hardware lookup table.
  val masks = VecInit(Seq(0x01, 0x02, 0x04, 0x80).map(_.U(8.W)))
  io.mask := masks(io.sel)
  // A Scala Int index selects one element during elaboration.
  io.third := io.table(2)
  // Element 0 lands in the least significant byte.
  io.packed := io.table.asUInt
}
