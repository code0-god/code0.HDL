set -e

# chiseltest simulates FIRRTL on the JVM through treadle — no Verilog, no
# verilator, no clock harness. That is why this pins Chisel 6: chiseltest is
# the only pure-JVM simulator and it stopped there.

CP=$(ls $CHISEL_JARS/*.jar | tr '\n' ':')
PLUGIN=$(ls $CHISEL_JARS/chisel-plugin*.jar | head -1)

mkdir -p classes
java -cp "$CP" scala.tools.nsc.Main \
  -classpath "$CP" -Xplugin:"$PLUGIN" -d classes Counter.scala Tb.scala

java -cp "$CP:classes" Main

# chiseltest writes under test_run_dir; surface it where the runner looks.
find test_run_dir -name "*.vcd" | head -1 | xargs -I{} cp {} dump.vcd
