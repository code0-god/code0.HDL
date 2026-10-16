import chisel3._

class Mux2 extends Module {
  val io = IO(new Bundle {
    val sel = Input(Bool())
    val in0 = Input(UInt(4.W))
    val in1 = Input(UInt(4.W))
    val out = Output(UInt(4.W))
  })
  println("ELABORATE Mux2")
  io.out := Mux(io.sel, io.in1, io.in0)
}

class Mux4 extends Module {
  val io = IO(new Bundle {
    val sel = Input(UInt(2.W))
    val in  = Input(Vec(4, UInt(4.W)))
    val out = Output(UInt(4.W))
  })

  // The low select bit chooses inside each pair.
  val lo = Module(new Mux2)
  lo.io.sel := io.sel(0)
  lo.io.in0 := io.in(0)
  lo.io.in1 := io.in(1)

  val hi = Module(new Mux2)
  hi.io.sel := io.sel(0)
  hi.io.in0 := io.in(2)
  hi.io.in1 := io.in(3)

  // The high select bit chooses between the two pair winners.
  val top = Module(new Mux2)
  top.io.sel := io.sel(1)
  top.io.in0 := lo.io.out
  top.io.in1 := hi.io.out

  io.out := top.io.out
}
