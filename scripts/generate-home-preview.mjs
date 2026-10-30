/**
 * Runs the home demo's three languages once and records what they printed.
 *
 * The home page paints that recording, so a visitor sees code, output and a
 * waveform before the reader explicitly starts a browser compiler.
 *
 *   node scripts/generate-home-preview.mjs
 *
 * Needs the app and Chrome. tests/lab-home-demo.test.mjs re-runs the same
 * three and fails when what they print no longer matches what is recorded here,
 * so a toolchain that moves under the demo is caught rather than served.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { smokeBrowser } from "./smoke-browser.mjs";

const BASE = process.env.LAB_BASE_URL ?? "http://localhost:3000";
const HOME = join(process.cwd(), "content", "home");

const VCD_RE = /---BEGIN VCD---\n([\s\S]*?)\n---END VCD---/;

/** Decode historical marker-framed recordings. New browser jobs return VCD separately. */
export function splitWaveform(stdout) {
  const match = VCD_RE.exec(stdout ?? "");
  if (!match) return { text: stdout ?? "", vcd: null };
  return { text: (stdout ?? "").replace(VCD_RE, "").trimEnd(), vcd: match[1] };
}

export function readDemo() {
  return parse(readFileSync(join(HOME, "demo.yaml"), "utf-8")).languages.map((language) => ({
    ...language,
    files: language.files.map((name) => ({
      name,
      content: readFileSync(join(HOME, language.id, name), "utf-8"),
    })),
  }));
}

export async function runDemoLanguage(language) {
  const [record] = await smokeBrowser(BASE, [{
    language: language.id, topic: "home", id: "counter",
    example: { command: language.command, files: language.files, waveform: true },
  }], 1_320_000);
  if (!record.ok) throw new Error(`${language.id}: ${JSON.stringify(record)}`);
  return { text: record.output.stdout, vcd: record.output.vcd };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const preview = {};
  for (const language of readDemo()) {
    const { text, vcd } = await runDemoLanguage(language);
    preview[language.id] = { stdout: text, vcd };
    const size = vcd ? `${Math.round(vcd.length / 1024)} KB of VCD` : "no VCD";
    console.log(`${language.id}: ${text.split("\n").length} lines, ${size}`);
  }
  const out = join(HOME, "preview.json");
  writeFileSync(out, `${JSON.stringify(preview, null, 2)}\n`);
  console.log(`wrote ${out}`);
}
