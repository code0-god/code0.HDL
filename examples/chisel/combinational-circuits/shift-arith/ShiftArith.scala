import chisel3._

class ShiftArith extends Module {
  val io = IO(new Bundle {
    val x        = Input(UInt(8.W))
    val y        = Input(UInt(8.W))
    val n        = Input(UInt(3.W))
    val shlConst = Output(UInt(11.W))
    val shrConst = Output(UInt(5.W))
    val shlDyn   = Output(UInt(15.W))
    val shrDyn   = Output(UInt(8.W))
    val sraConst = Output(SInt(6.W))
    val sraDyn   = Output(SInt(8.W))
    val sum      = Output(UInt(8.W))
    val sumWide  = Output(UInt(9.W))
    val diff     = Output(UInt(8.W))
    val diffWide = Output(UInt(9.W))
    val prod     = Output(UInt(16.W))
    val quot     = Output(UInt(8.W))
    val rem      = Output(UInt(8.W))
    val quarter  = Output(UInt(8.W))
    val ltU      = Output(Bool())
    val ltS      = Output(Bool())
  })

  // A Scala Int shift amount is fixed during elaboration: only wiring.
  val shlConst = io.x << 3
  val shrConst = io.x >> 3
  // A UInt shift amount builds a shifter; << leaves room for the largest amount.
  val shlDyn = io.x << io.n
  val shrDyn = io.x >> io.n
  // >> on an SInt copies the sign bit into the vacated high bits.
  val sraConst = io.x.asSInt >> 2
  val sraDyn   = io.x.asSInt >> io.n
  // + and - wrap at the wider operand's width; +& and -& keep one more bit.
  val sum      = io.x + io.y
  val sumWide  = io.x +& io.y
  val diff     = io.x - io.y
  val diffWide = io.x -& io.y
  // * keeps every product bit; / and % build a divider.
  val prod = io.x * io.y
  val quot = io.x / io.y
  val rem  = io.x % io.y
  val quarter = io.x / 4.U
  // The same bits compare differently as UInt and as SInt.
  val ltU = io.x < io.y
  val ltS = io.x.asSInt < io.y.asSInt

  println(s"WIDTH x<<3=${shlConst.getWidth} x>>3=${shrConst.getWidth} x<<n=${shlDyn.getWidth} " +
    s"x>>n=${shrDyn.getWidth} s>>2=${sraConst.getWidth} s>>n=${sraDyn.getWidth}")
  println(s"WIDTH x+y=${sum.getWidth} x+&y=${sumWide.getWidth} x-y=${diff.getWidth} x-&y=${diffWide.getWidth} " +
    s"x*y=${prod.getWidth} x/y=${quot.getWidth} x%y=${rem.getWidth} x<y=${ltU.getWidth}")

  io.shlConst := shlConst
  io.shrConst := shrConst
  io.shlDyn   := shlDyn
  io.shrDyn   := shrDyn
  io.sraConst := sraConst
  io.sraDyn   := sraDyn
  io.sum      := sum
  io.sumWide  := sumWide
  io.diff     := diff
  io.diffWide := diffWide
  io.prod     := prod
  io.quot     := quot
  io.rem      := rem
  io.quarter  := quarter
  io.ltU      := ltU
  io.ltS      := ltS
}
