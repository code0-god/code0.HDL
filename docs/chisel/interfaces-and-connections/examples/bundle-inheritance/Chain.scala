import chisel3._

class Link extends Bundle {
  val data  = Output(UInt(8.W))
  val valid = Output(Bool())
}

// A subclass inherits data and valid and adds one more field.
class ParityLink extends Link {
  val parity = Output(Bool())
}

// Flipped turns every field of in into an input of the stage.
class StageIO extends Bundle {
  val in  = Flipped(new ParityLink)
  val out = new ParityLink
}

class AddOne extends Module {
  val io = IO(new StageIO)
  // Drop the word if its parity bit disagrees with the data.
  val parityOk = io.in.data.xorR === io.in.parity
  val sum      = io.in.data + 1.U
  io.out.data   := sum
  io.out.valid  := io.in.valid && parityOk
  io.out.parity := sum.xorR
}

class Chain extends Module {
  val io = IO(new StageIO)
  val first  = Module(new AddOne)
  val second = Module(new AddOne)
  first.io.in  <> io.in
  second.io.in <> first.io.out
  io.out       <> second.io.out
}
