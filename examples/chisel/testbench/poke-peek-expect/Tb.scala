import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  test(new Acc) { dut =>
    // chiseltest has already pulsed reset once before this line runs.
    println(s"START sum=${dut.io.sum.peek().litValue} reset=${dut.reset.peek().litValue}")
    dut.io.en.poke(true.B)
    dut.io.in.poke(3.U)
    println(s"POKE next=${dut.io.next.peek().litValue} sum=${dut.io.sum.peek().litValue}")
    dut.clock.step()
    println(s"STEP next=${dut.io.next.peek().litValue} sum=${dut.io.sum.peek().litValue}")
    // A poked value stays until the testbench pokes again.
    dut.io.en.poke(false.B)
    dut.clock.step(2)
    dut.io.sum.expect(3.U)
    println(s"HOLD sum=${dut.io.sum.peek().litValue}")
    dut.reset.poke(true.B)
    dut.clock.step()
    dut.reset.poke(false.B)
    dut.io.sum.expect(0.U)
    println("RESET sum=0 checked")
  }
}
