import chisel3._
import chiseltest._
import chiseltest.RawTester.test

class Link extends Bundle {
  val data  = UInt(8.W)
  val valid = Bool()
}

// A request that also carries the id of the unit that sent it.
class TaggedLink extends Link {
  val tag = UInt(4.W)
}

// Delays a tagged request by one cycle to break a long timing path.
class Retime extends Module {
  val io = IO(new Bundle {
    val in  = Input(new TaggedLink)
    val out = Output(new TaggedLink)
  })

  val stage = Reg(new Link)
  stage := io.in
  io.out.data  := stage.data
  io.out.valid := stage.valid
  io.out.tag   := io.in.tag
}

object Main extends App {
  test(new Retime) { dut =>
    // Each entry is (data, valid, tag); out shows the entry from one line earlier.
    val requests = Seq((10, 1, 1), (20, 1, 2), (30, 0, 3), (40, 1, 4), (0, 0, 0))
    for (((data, valid, tag), cycle) <- requests.zipWithIndex) {
      dut.io.in.data.poke(data.U)
      dut.io.in.valid.poke((valid == 1).B)
      dut.io.in.tag.poke(tag.U)
      val out = dut.io.out
      if (cycle > 0)
        println(s"cycle=$cycle in data=$data valid=$valid tag=$tag | out data=${out.data.peek().litValue} valid=${out.valid.peek().litValue} tag=${out.tag.peek().litValue}")
      dut.clock.step()
    }
  }
}
