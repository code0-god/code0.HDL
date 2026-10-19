import chisel3._

class Sample extends Bundle {
  val addr = UInt(8.W)
  val ok   = Bool()
}

class Tracer extends Module {
  val io = IO(new Bundle {
    val in = Input(UInt(8.W))
  })
  val cycle = RegInit(0.U(8.W))
  cycle := cycle + 1.U
  val last = RegNext(io.in, 0.U)
  val window = VecInit(io.in, last)
  val s = Wire(new Sample)
  s.addr := io.in
  s.ok := io.in(0)

  // One line per rising edge, with the values seen just before it.
  printf(cf"[$cycle%d] in=${io.in}%d hex=${io.in}%x bin=${io.in}%b win=$window s=$s\n")
  // A printf inside when fires only on cycles where the condition holds.
  when (io.in === 0.U) {
    printf(cf"[$cycle] zero input\n")
  }
  // C-style: a plain format string followed by the arguments.
  printf("C-style in=%d last=%x\n", io.in, last)
}
