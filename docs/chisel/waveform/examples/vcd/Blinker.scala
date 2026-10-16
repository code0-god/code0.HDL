import chisel3._

class Blinker extends Module {
  val io = IO(new Bundle {
    val en    = Input(Bool())
    val led   = Output(Bool())
    val count = Output(UInt(3.W))
  })
  val count = RegInit(0.U(3.W))
  // A named val becomes a signal in the waveform.
  val wrap = count === 5.U
  when (io.en) {
    count := Mux(wrap, 0.U, count + 1.U)
  }
  val led = RegInit(false.B)
  when (io.en && wrap) {
    led := !led
  }
  io.led := led
  io.count := count
}
