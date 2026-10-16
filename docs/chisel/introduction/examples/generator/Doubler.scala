import chisel3._

class Doubler(stages: Int) extends Module {
  val io = IO(new Bundle {
    val in  = Input(UInt(8.W))
    val out = Output(UInt(8.W))
  })

  // A Scala var holds a reference to a hardware node, not a runtime value.
  var x = io.in
  for (i <- 1 to stages) {
    println(s"ELABORATE adder $i")
    x = x + x
  }
  io.out := x
}
