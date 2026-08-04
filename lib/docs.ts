import { readFileSync } from "fs";
import { join } from "path";
import type { LabFile } from "@/lib/lab/runtimes";

export const LANGUAGES = ["verilog", "bsv", "chisel"] as const;
export const TOPICS = ["basic-syntax", "module", "testbench", "waveform"] as const;

export interface DocExample {
  /** Piston runtime the example is executed under. */
  runtime: string;
  /** Shell line the panel runs once the files are in place. */
  command: string;
  files: LabFile[];
}

export interface Doc {
  source: string;
  title: string;
  example: DocExample | null;
}

/**
 * A fenced block carries its filename in the info string: ```verilog tb.v.
 * Blocks without one are prose illustrations, not part of the runnable set.
 */
const FENCE_RE = /^```[a-zA-Z0-9+#-]*[ \t]+([^\s`]+)[ \t]*\n([\s\S]*?)^```/gm;

function frontmatter(source: string): Record<string, string> {
  const match = /^---\n([\s\S]*?)\n---/.exec(source);
  if (!match) return {};
  const out: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const kv = /^([a-zA-Z_]+):\s*(.*)$/.exec(line);
    if (kv) out[kv[1]] = kv[2].trim().replace(/^"(.*)"$/, "$1");
  }
  return out;
}

export function readDoc(language: string, topic: string): Doc {
  const source = readFileSync(join(process.cwd(), "docs", language, `${topic}.mdx`), "utf-8");
  const meta = frontmatter(source);

  const files: LabFile[] = [];
  for (const match of source.matchAll(FENCE_RE)) {
    files.push({ name: match[1], content: match[2] });
  }

  return {
    source,
    title: meta.title ?? `${language} — ${topic}`,
    example:
      meta.runtime && meta.command && files.length > 0
        ? { runtime: meta.runtime, command: meta.command, files }
        : null,
  };
}
