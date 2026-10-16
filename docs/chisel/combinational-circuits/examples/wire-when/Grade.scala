import chisel3._

class Grade extends Module {
  val io = IO(new Bundle {
    val level = Input(UInt(8.W))
    val force = Input(Bool())
    val grade = Output(UInt(2.W))
    val alarm = Output(Bool())
  })

  val grade = Wire(UInt(2.W))
  // The first true condition in the chain chooses the connection.
  when (io.level > 200.U) {
    grade := 3.U
  } .elsewhen (io.level > 100.U) {
    grade := 2.U
  } .elsewhen (io.level > 0.U) {
    grade := 1.U
  } .otherwise {
    grade := 0.U
  }
  // A later connection wins over the chain whenever force is high.
  when (io.force) {
    grade := 0.U
  }
  io.grade := grade

  // WireDefault drives the wire on every path that has no other connection.
  val alarm = WireDefault(false.B)
  when (grade === 3.U) {
    alarm := true.B
  }
  io.alarm := alarm
}
