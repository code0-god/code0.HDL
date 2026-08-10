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
# sbt is downloaded into .cache rather than taken from PATH. The build below is
# sbt 1 source — `.value.files` on a classpath became a FileConverter call in
# sbt 2 — and a machine that installed sbt from today's instructions gets sbt 2,
# which compiled this file into an error. A pinned launcher and a pinned
# build.properties mean the version that resolves these jars is the version this
# script was written against, whatever the host happens to have.
#
set -euo pipefail

HERE=$(cd "$(dirname "$0")" && pwd)
. "$HERE/progress.sh"
. "$HERE/verified-download.sh"
OUT="$HERE/.cache/chisel-jars"
WORK="$HERE/.cache/chisel-stage"

# 1, not 2. See the note above.
SBT_VERSION=1.12.14
SBT_DIR="$HERE/.cache/sbt/$SBT_VERSION"
SBT_ARCHIVE="$HERE/.cache/sbt-$SBT_VERSION.tgz"
# Upstream checksum asset: https://github.com/sbt/sbt/releases/download/v1.12.14/sbt-1.12.14.tgz.sha256
SBT_SHA256=cd17daae220ff264faa4251334522444518584f0eb2ee82da01523a9b9002b7e

# Chisel 6, not 7, on purpose. chiseltest is the only pure-JVM simulator for
# Chisel and it stopped at 6 — under 7 it dies on a removed internal class.
# Chisel 7 would mean verilator, which needs a C++ compile per run and does
# not fit the sandbox's time and process ceilings.
CHISEL_VERSION=${CHISEL_VERSION:-6.7.0}
CHISELTEST_VERSION=${CHISELTEST_VERSION:-6.0.0}
# chisel-plugin is published per exact Scala version; 6.7.0 stops at 2.13.16.
SCALA_VERSION=${SCALA_VERSION:-2.13.16}

download_sbt() {
    curl -fsSL --max-time 600 -o "$2" "$1"
}

ensure_sbt_archive() {
    local url=$1
    if verified_cache_valid "$SBT_ARCHIVE" "$SBT_SHA256"; then
        echo "sbt $SBT_VERSION archive cached"
        return
    fi
    if [ -e "$SBT_ARCHIVE" ]; then
        echo "cached checksum mismatch: $(basename "$SBT_ARCHIVE"); replacing" >&2
    fi
    progress_run "downloading sbt $SBT_VERSION (~165 MB)" "$HERE/.cache/sbt-download.log" verified_download "$SBT_ARCHIVE" "$SBT_SHA256" download_sbt "$url" || exit 1
}

ensure_sbt() {
    if [ -n "${SBT:-}" ]; then
        echo "using SBT=$SBT"
        return
    fi

    SBT="$SBT_DIR/sbt/bin/sbt"
    local url="https://github.com/sbt/sbt/releases/download/v$SBT_VERSION/sbt-$SBT_VERSION.tgz"
    ensure_sbt_archive "$url"
    if [ -x "$SBT" ]; then
        echo "sbt $SBT_VERSION already in $SBT_DIR"
        return
    fi

    command -v java >/dev/null || { echo "java not found on PATH — sbt needs a JDK 17+" >&2; exit 1; }

    rm -rf "$SBT_DIR"
    mkdir -p "$SBT_DIR"
    tar -xzf "$SBT_ARCHIVE" -C "$SBT_DIR" || { rm -rf "$SBT_DIR"; exit 1; }
    [ -x "$SBT" ] || { echo "sbt tarball did not contain bin/sbt" >&2; exit 1; }
}

ensure_sbt

rm -rf "$WORK"
mkdir -p "$WORK/project" "$OUT"

# The launcher reads this before it reads anything else. Without it the launcher
# picks its own default, which is how an sbt 2 install ended up compiling an
# sbt 1 build file.
echo "sbt.version=$SBT_VERSION" > "$WORK/project/build.properties"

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

_resolve() { cd "$WORK" && "$SBT" -batch printClasspath; }
progress_run \
    "resolving chisel $CHISEL_VERSION + chiseltest $CHISELTEST_VERSION / scala $SCALA_VERSION via sbt $SBT_VERSION" \
    "$WORK/cp.log" _resolve || exit 1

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
