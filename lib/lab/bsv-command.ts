import type { LabFile } from "./runtimes.ts";
import { LIMITS, utf8ByteLength, validateFiles } from "./runtimes.ts";

type BsvStep =
  | Readonly<{ kind: "compile"; top: string; entry: string; showSchedule: boolean }>
  | Readonly<{ kind: "schedule"; name: string }>;

export type BsvCommand =
  | Readonly<{
      ok: true;
      files: readonly LabFile[];
      steps: readonly BsvStep[];
      simulation: Readonly<{ top: string; output: string; runtimeArgs?: readonly string[] }> | null;
    }>
  | Readonly<{ ok: false; failure: "unsupported-command" | "unsupported-bdpi" | "invalid-input" }>;

const identifier = /^[A-Za-z_][A-Za-z0-9_$]*$/;
const filename = /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/;
const unsupported = { ok: false, failure: "unsupported-command" } as const;

/** Parse the public BSC compile/link/schedule grammar, never a shell script. */
export function parseBsvCommand(command: string, files: unknown): BsvCommand {
  const validated = validateFiles(files);
  if (!validated.ok) return { ok: false, failure: "invalid-input" };
  const names = new Set(validated.files.map(({ name }) => name));
  if (names.size !== validated.files.length ||
    validated.files.some(({ name }) => !filename.test(name)) ||
    utf8ByteLength(command) + validated.files.reduce(
      (total, { content }) => total + utf8ByteLength(content), 0,
    ) > LIMITS.maxTotalBytes) return { ok: false, failure: "invalid-input" };

  const commands = command.trim().split(/\s*&&\s*/).map((part) => part.trim().split(/\s+/));
  if (commands.some(([name]) => name === "gcc" || name === "g++")) {
    return { ok: false, failure: "unsupported-bdpi" };
  }
  const steps: BsvStep[] = [];
  let simulation: Readonly<{ top: string; output: string; runtimeArgs?: readonly string[] }> | null = null;
  for (let index = 0; index < commands.length; index++) {
    const args = commands[index];
    if (!args) return unsupported;
    if (args[0] === "cat") {
      const name = args[1];
      if (args.length !== 2 || !name || !steps.some(
        (step) => step.kind === "compile" && step.showSchedule && name === `${step.top}.sched`,
      )) return unsupported;
      steps.push({ kind: "schedule", name });
      continue;
    }
    if (args[0] !== "bsc") return unsupported;
    if (args.includes("-e")) {
      const link = /^bsc -verilog (?:-e (\S+) -vsim iverilog|-vsim iverilog -e (\S+))(?: -vsearch \.)? -o (\S+)$/
        .exec(args.join(" "));
      const top = link?.[1] ?? link?.[2];
      const output = link?.[3];
      const runtime = commands[index + 1];
      if (!top || !identifier.test(top) || !output || !filename.test(output) ||
        output.includes("..") || output.length > LIMITS.maxFilenameLength ||
        index !== commands.length - 2 || runtime?.[0] !== "vvp" || runtime[1] !== output ||
        runtime.length < 2 || runtime.length > 3 ||
        (runtime[2] !== undefined && runtime[2] !== "+bscvcd")) {
        return unsupported;
      }
      if (names.has(output) || (!names.has(`${top}.v`) &&
        !steps.some((step) => step.kind === "compile" && step.top === top))) {
        return { ok: false, failure: "invalid-input" };
      }
      simulation = { top, output, ...(runtime[2] ? { runtimeArgs: [runtime[2]] } : {}) };
      break;
    }
    let top: string | undefined;
    let entry: string | undefined;
    const flags = new Set<string>();
    for (let argument = 1; argument < args.length; argument++) {
      const value = args[argument];
      if (value === "-verilog" || value === "-u" || value === "-show-schedule") {
        if (flags.has(value)) return unsupported;
        flags.add(value);
      } else if (value === "-g" && top === undefined) {
        top = args[++argument];
        if (!top || !identifier.test(top)) return unsupported;
      } else if (argument === args.length - 1 && value?.endsWith(".bsv") &&
        filename.test(value) && !value.includes("..")) {
        entry = value;
      } else return unsupported;
    }
    if (!flags.has("-verilog") || !top || !entry) return unsupported;
    if (!names.has(entry)) return { ok: false, failure: "invalid-input" };
    steps.push({ kind: "compile", top, entry, showSchedule: flags.has("-show-schedule") });
  }
  if (!steps.some((step) => step.kind === "compile")) return unsupported;
  return { ok: true, files: validated.files, steps, simulation };
}
