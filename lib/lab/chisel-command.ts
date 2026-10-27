import { validateFiles } from "./runtimes.ts";
import type { LabFile } from "./runtimes.ts";
import type { LabExecutionFailure } from "./execution.ts";

export const CHISEL_COMMAND = `CP=$(printf '%s:' $CHISEL_JARS/*.jar) && mkdir -p classes && java -cp "$CP" scala.tools.nsc.Main -classpath "$CP" -Xplugin:$(ls $CHISEL_JARS/chisel-plugin*.jar) -language:reflectiveCalls -d classes *.scala && java -cp "$CP:classes" Main`;

const BUILD_SCRIPT = `set -e
CP=$(ls $CHISEL_JARS/*.jar | tr '\\n' ':')
PLUGIN=$(ls $CHISEL_JARS/chisel-plugin*.jar | head -1)
mkdir -p classes
java -cp "$CP" scala.tools.nsc.Main -classpath "$CP" -Xplugin:"$PLUGIN" -d classes Counter.scala Tb.scala
java -cp "$CP:classes" Main
find test_run_dir -name "*.vcd" | head -1 | xargs -I{} cp {} dump.vcd`;

const shellShape = (text: string) => text.replace(/^\s*#.*$/gm, "").replace(/\\\r?\n/g, " ").trim().replace(/\s+/g, " ");

export type ChiselCommand = Readonly<{
  ok: true;
  files: readonly LabFile[];
  scalaFiles: readonly string[];
  flags: readonly string[];
  copyFirstVcd: boolean;
}> | Readonly<{ ok: false; failure: LabExecutionFailure }>;

/** Translate the two supported shell pipelines, never pretend to run a shell. */
export function parseChiselCommand(command: string, files: readonly LabFile[]): ChiselCommand {
  const input = validateFiles(files);
  if (!input.ok || new Set(files.map((file) => file.name)).size !== files.length)
    return { ok: false, failure: "invalid-input" };
  if (files.some((file) => !/^[\w.-]+\.scala$/.test(file.name) && file.name !== "build.sh"))
    return { ok: false, failure: "invalid-input" };
  const inline = command.trim() === CHISEL_COMMAND;
  const script = files.find((file) => file.name === "build.sh");
  const build = command.trim() === "bash build.sh" && script !== undefined &&
    shellShape(script.content) === shellShape(BUILD_SCRIPT);
  if (!inline && !build) return { ok: false, failure: "unsupported-command" };
  const scalaFiles = inline
    ? files.map((file) => file.name).filter((name) => name.endsWith(".scala")).sort()
    : ["Counter.scala", "Tb.scala"];
  if (!scalaFiles.length || scalaFiles.some((name) => !files.some((file) => file.name === name)))
    return { ok: false, failure: "invalid-input" };
  return { ok: true, files: input.files, scalaFiles, flags: inline ? ["-language:reflectiveCalls"] : [], copyFirstVcd: build };
}
