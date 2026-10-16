import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class HexChar extends Module {
  val io = IO(new Bundle {
    val digit = Input(UInt(4.W))
    val ascii = Output(UInt(8.W))
  })

  io.ascii := Mux(io.digit < 10.U, '0'.U + io.digit, 'a'.U + (io.digit - 10.U))
}

// The same hardware plus one trace line per rising edge: the digit in hex
// next to the character it became.
class TracedHexChar extends HexChar {
  printf(cf"digit=${io.digit}%x char=${io.ascii}%c code=${io.ascii}%d\n")
}

object Main extends App {
  test(new TracedHexChar) { dut =>
    for (d <- 0 until 16) {
      dut.io.digit.poke(d.U)
      dut.clock.step()
    }
  }
}
