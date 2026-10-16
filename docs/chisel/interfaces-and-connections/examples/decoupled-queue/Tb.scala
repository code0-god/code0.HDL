import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Pipeline) { dut =>
    for (cycle <- 0 until 9) {
      // The testbench is the consumer: it refuses data for three cycles.
      val ready = cycle >= 3
      dut.io.out.ready.poke(ready.B)
      val enq   = dut.io.enqFire.peek().litToBoolean
      val valid = dut.io.out.valid.peek().litToBoolean
      val bits  = dut.io.out.bits.peek().litValue
      val deq   = if (valid && ready) s"$bits" else "-"
      println(s"cycle=$cycle ready=${ready.B.litValue} enq=${enq.B.litValue} count=${dut.io.count.peek().litValue} deq=$deq")
      dut.clock.step()
    }
  }
}
