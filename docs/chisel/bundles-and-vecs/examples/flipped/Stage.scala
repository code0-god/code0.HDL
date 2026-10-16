import chisel3._
import chisel3.reflect.DataMirror

class Link extends Bundle {
  val data  = Output(UInt(8.W))
  val ready = Input(Bool())
}

class Stage extends Module {
  // Flipped turns every Output in Link into an Input and the reverse.
  val up   = IO(Flipped(new Link))
  val down = IO(new Link)
  for ((name, port) <- Seq("up.data" -> up.data, "up.ready" -> up.ready,
                           "down.data" -> down.data, "down.ready" -> down.ready)) {
    println(s"DIRECTION $name = ${DataMirror.directionOf(port)}")
  }

  down.data := up.data + 1.U
  up.ready  := down.ready
}
