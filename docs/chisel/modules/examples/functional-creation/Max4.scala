import chisel3._

class Max2 extends Module {
  val io = IO(new Bundle {
    val a   = Input(UInt(8.W))
    val b   = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })
  println("ELABORATE Max2")
  io.out := Mux(io.a > io.b, io.a, io.b)
}

// The companion apply hides the port wiring behind a function call.
object Max2 {
  def apply(a: UInt, b: UInt): UInt = {
    val m = Module(new Max2)
    m.io.a := a
    m.io.b := b
    m.io.out
  }
}

class Max4 extends Module {
  val io = IO(new Bundle {
    val in  = Input(Vec(4, UInt(8.W)))
    val out = Output(UInt(8.W))
  })
  // Every Max2(...) call instantiates one more module.
  io.out := Max2(Max2(io.in(0), io.in(1)), Max2(io.in(2), io.in(3)))
}
