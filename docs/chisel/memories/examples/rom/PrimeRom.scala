import chisel3._
import chisel3.util.Counter

class PrimeRom extends Module {
  val io = IO(new Bundle {
    val addr = Output(UInt(3.W))
    val data = Output(UInt(8.W))
    val wrap = Output(Bool())
  })

  // Scala computes the contents; VecInit turns them into constant hardware.
  val primes = Seq(2, 3, 5, 7, 11, 13)
  val table  = VecInit(primes.map(_.U))
  println(s"ELABORATE entries=${table.length} width=${table(0).getWidth}")

  // Counter(n) is a register that counts 0 to n-1 and wraps.
  val c    = Counter(table.length)
  val wrap = c.inc()

  io.addr := c.value
  io.data := table(c.value)
  io.wrap := wrap
}
