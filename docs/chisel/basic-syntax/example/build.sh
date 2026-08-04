set -e

CP=$(ls $CHISEL_JARS/*.jar | tr '\n' ':')
PLUGIN=$(ls $CHISEL_JARS/chisel-plugin*.jar | head -1)

mkdir -p classes
java -cp "$CP" scala.tools.nsc.Main \
  -classpath "$CP" -Xplugin:"$PLUGIN" -d classes \
  Passthrough.scala Tb.scala

java -cp "$CP:classes" Main
