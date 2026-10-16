import chisel3._
import chiseltest._
import chiseltest.RawTester.test

object Main extends App {
  val configs = Seq(AccConfig(4, withCarry = true), AccConfig(8, withCarry = false))
  // Each configuration elaborates a different circuit.
  for (cfg <- configs) {
    test(new Accumulator(cfg)) { dut =>
      println(s"CONFIG width=${cfg.width} carryPort=${dut.carry.isDefined}")
      for (v <- Seq(5, 6, 7)) {
        dut.io.in.poke(v.U)
        // An absent port is None, so the testbench prints a dash.
        val c = dut.carry.map(_.peek().litValue.toString).getOrElse("-")
        println(s"ADD in=$v sum=${dut.io.sum.peek().litValue} carry=$c")
        dut.clock.step()
      }
      println(s"FINAL sum=${dut.io.sum.peek().litValue}")
    }
  }
}
