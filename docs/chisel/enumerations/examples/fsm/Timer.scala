import chisel3._
import chisel3.util._

// Three named states; Chisel picks the encoding and the width.
object State extends ChiselEnum {
  val sIdle, sCount, sDone = Value
}

class Timer extends Module {
  val io = IO(new Bundle {
    val start = Input(Bool())
    val state = Output(State())
    val done  = Output(Bool())
  })
  val state = RegInit(State.sIdle)
  val left  = RegInit(0.U(2.W))

  switch(state) {
    is(State.sIdle) {
      when(io.start) {
        state := State.sCount
        left  := 2.U
      }
    }
    is(State.sCount) {
      when(left === 0.U) {
        state := State.sDone
      }.otherwise {
        left := left - 1.U
      }
    }
    is(State.sDone) {
      state := State.sIdle
    }
  }

  io.state := state
  io.done  := state === State.sDone
}
