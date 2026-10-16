import chisel3._
import chisel3.util.Cat

object Logic {
  // Every call adds one more full adder to the module being built.
  def fullAdd(a: Bool, b: Bool, cin: Bool): (Bool, Bool) = {
    println("ELABORATE fullAdd")
    val sum  = a ^ b ^ cin
    val cout = (a && b) || (a && cin) || (b && cin)
    (sum, cout)
  }
}

class Ripple(width: Int) extends Module {
  val io = IO(new Bundle {
    val a   = Input(UInt(width.W))
    val b   = Input(UInt(width.W))
    val sum = Output(UInt((width + 1).W))
  })

  // carry is a Scala var naming the newest carry node.
  var carry = false.B
  val bits = for (i <- 0 until width) yield {
    val (s, c) = Logic.fullAdd(io.a(i), io.b(i), carry)
    carry = c
    s
  }
  // Reversing puts bit 0 last, so Cat places it in the LSB.
  io.sum := Cat(carry +: bits.reverse)
}
