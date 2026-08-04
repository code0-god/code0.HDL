#!/usr/bin/env bash
#
# Collect Chisel and its full transitive classpath into .cache/chisel-jars/.
#
# The sandbox has no network, so nothing can be resolved at run time — every
# jar the compile and run steps need has to be inside the package. This uses
# sbt on the host to do the resolving, then copies the resulting classpath.
#
# The Scala compiler is included deliberately: user code is .scala and has to
# be compiled inside the sandbox, where sbt does not exist.
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
OUT="$HERE/.cache/chisel-jars"
WORK="$HERE/.cache/chisel-stage"

# Chisel 6, not 7, on purpose. chiseltest is the only pure-JVM simulator for
# Chisel and it stopped at 6 — under 7 it dies on a removed internal class.
# Chisel 7 would mean verilator, which needs a C++ compile per run and does
# not fit the sandbox's time and process ceilings.
CHISEL_VERSION=${CHISEL_VERSION:-6.7.0}
CHISELTEST_VERSION=${CHISELTEST_VERSION:-6.0.0}
# chisel-plugin is published per exact Scala version; 6.7.0 stops at 2.13.16.
SCALA_VERSION=${SCALA_VERSION:-2.13.16}

command -v sbt >/dev/null || { echo "sbt not found on PATH" >&2; exit 1; }

rm -rf "$WORK"
mkdir -p "$WORK/project" "$OUT"

cat > "$WORK/build.sbt" <<EOF
ThisBuild / scalaVersion := "$SCALA_VERSION"
lazy val root = (project in file("."))
  .settings(
    name := "chisel-stage",
    libraryDependencies ++= Seq(
      "org.chipsalliance" %% "chisel" % "$CHISEL_VERSION",
      "edu.berkeley.cs" %% "chiseltest" % "$CHISELTEST_VERSION",
      "org.scala-lang" % "scala-compiler" % "$SCALA_VERSION"
    ),
    addCompilerPlugin("org.chipsalliance" % "chisel-plugin" % "$CHISEL_VERSION" cross CrossVersion.full),
    Compile / packageBin / publishArtifact := false
  )

// Print one absolute jar path per line for the copy step below.
lazy val printClasspath = taskKey[Unit]("dump runtime classpath")
printClasspath := {
  (Compile / dependencyClasspath).value.files.foreach(f => println("JAR:" + f.getAbsolutePath))
}
EOF

echo "resolving chisel $CHISEL_VERSION + chiseltest $CHISELTEST_VERSION / scala $SCALA_VERSION via sbt…"
( cd "$WORK" && sbt -batch printClasspath ) > "$WORK/cp.log" 2>&1 || {
    tail -30 "$WORK/cp.log" >&2
    echo "sbt failed — see $WORK/cp.log" >&2
    exit 1
}

rm -f "$OUT"/*.jar
count=0
while IFS= read -r jar; do
    [ -f "$jar" ] || continue
    cp -n "$jar" "$OUT/" 2>/dev/null || true
    count=$((count + 1))
done < <(grep '^JAR:' "$WORK/cp.log" | sed 's/^JAR://')

# The compiler plugin is not on dependencyClasspath but Chisel does not compile
# without it. Coursier's cache lives in a different place on macOS than Linux.
# find exits non-zero when one of the roots is missing, which under set -e
# would kill the script before either branch below runs.
plugin=$(find \
    "$HOME/Library/Caches/Coursier" \
    "$HOME/.cache/coursier" \
    "$HOME/.ivy2" \
    -name "chisel-plugin*${CHISEL_VERSION}*.jar" 2>/dev/null | head -1 || true)

if [ -n "$plugin" ]; then
    cp -n "$plugin" "$OUT/"
    echo "compiler plugin: $(basename "$plugin")"
else
    echo "WARNING: chisel-plugin jar not found — Chisel will not compile without it" >&2
fi

echo "staged $count classpath entries -> $OUT"
ls "$OUT" | wc -l | xargs echo "jars in place:"
