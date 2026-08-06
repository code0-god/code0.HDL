/**
 * Runs the home demo's three languages once and records what they printed.
 *
 * The home page paints that recording, so a visitor sees code, output and a
 * waveform without the page having called the sandbox at all. Only pressing Run
 * spends a slot. Bots and bounces cost nothing.
 *
 *   node scripts/generate-home-preview.mjs
 *
 * Needs the app and Piston up. tests/lab-home-demo.test.mjs re-runs the same
 * three and fails when what they print no longer matches what is recorded here,
 * so a toolchain that moves under the demo is caught rather than served.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

const BASE = process.env.LAB_BASE_URL ?? "http://localhost:3000";
const HOME = join(process.cwd(), "content", "home");

const VCD_RE = /---BEGIN VCD---\n([\s\S]*?)\n---END VCD---/;

/** Mirrors splitWaveform in lib/lab/client.ts, which is TypeScript. */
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
  const res = await fetch(`${BASE}/api/lab/execute`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE,
      // A distinct client IP per call, so generating three in a row does not
      // trip the per-IP budget. Same seam the suites use.
      "x-forwarded-for": `10.8.0.${Math.floor(Math.random() * 250)}`,
    },
    body: JSON.stringify({
      language: "lab",
      files: [{ name: "main.sh", content: language.command }, ...language.files],
    }),
  });

  const body = await res.json();
  if (!res.ok || body.error) {
    throw new Error(`${language.id}: ${body.message ?? body.error ?? res.status}`);
  }
  if (body.run?.code !== 0) {
    throw new Error(`${language.id} exited ${body.run?.code}\n${body.run?.stderr ?? ""}`);
  }
  return splitWaveform(body.run?.stdout ?? "");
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
