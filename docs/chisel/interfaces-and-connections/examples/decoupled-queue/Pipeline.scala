import chisel3._
import chisel3.util._

class Producer extends Module {
  val io = IO(new Bundle {
    val out = Decoupled(UInt(8.W))
  })
  val sent = RegInit(0.U(3.W))
  // Offer five values; advance only when the consumer took one.
  io.out.valid := sent < 5.U
  io.out.bits  := 10.U + sent
  when(io.out.fire) {
    sent := sent + 1.U
  }
}

class Pipeline extends Module {
  val io = IO(new Bundle {
    val out     = Decoupled(UInt(8.W))
    val enqFire = Output(Bool())
    val count   = Output(UInt(2.W))
  })
  val producer = Module(new Producer)
  val queue    = Module(new Queue(UInt(8.W), 2))

  // One <> per link connects valid, bits, and ready in their own directions.
  queue.io.enq <> producer.io.out
  io.out <> queue.io.deq

  io.enqFire := queue.io.enq.fire
  io.count   := queue.io.count
}
