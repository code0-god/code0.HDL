import assert from "node:assert/strict";

export const uncomment = (source) => source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");

export function balanced(text, start, open = "(", close = ")") {
  assert.equal(text[start], open);
  let depth = 0;
  let quoted = false;
  for (let i = start; i < text.length; i++) {
    if (text[i] === '"' && text[i - 1] !== "\\") quoted = !quoted;
    if (quoted) continue;
    if (text[i] === open) depth++;
    if (text[i] === close && --depth === 0) return i;
  }
  throw new Error(`Unclosed ${open}: ${text.slice(start, start + 100)}`);
}

export function splitTop(text, separator) {
  const parts = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if ("({[".includes(text[i])) depth++;
    if (")}]".includes(text[i])) depth--;
    if (depth === 0 && text.startsWith(separator, i)) {
      parts.push(text.slice(start, i).trim());
      i += separator.length - 1;
      start = i + 1;
    }
  }
  return [...parts, text.slice(start).trim()];
}

function blockEnd(text, start) {
  const words = /"(?:\\.|[^"\\])*"|\b(begin|end)\b/g;
  words.lastIndex = start;
  let depth = 0;
  for (let match; (match = words.exec(text));) {
    if (!match[1]) continue;
    depth += match[1] === "begin" ? 1 : -1;
    if (depth === 0) return words.lastIndex;
  }
  throw new Error("Unclosed checker block");
}

export function observationChecks(source, language) {
  const text = uncomment(source);
  const checks = [];
  let output = "";
  let from = 0;
  const statements = /\bif\s*\(/g;
  for (let match; (match = statements.exec(text));) {
    const open = text.indexOf("(", match.index);
    const close = balanced(text, open);
    const bodyStart = close + 1 + (text.slice(close + 1).match(/^\s*/)?.[0].length ?? 0);
    if (!text.startsWith("begin", bodyStart)) continue;
    const end = blockEnd(text, bodyStart);
    const body = text.slice(bodyStart, end);
    if (!/\$finish\s*\(\s*1\s*\)/.test(body)) continue;
    const condition = text.slice(open + 1, close).trim();
    const fields = splitTop(condition, "||").map((part) => {
      const unwrapped = part.startsWith("(") && balanced(part, 0) === part.length - 1 ? part.slice(1, -1) : part;
      const terms = splitTop(unwrapped, "&&");
      const term = terms.at(-1);
      const compared = term.match(/^([\s\S]*?)\s*(?:!==|!=|===|==|>=|<=|>|<)\s*([\s\S]+)$/);
      return { expression: compared ? compared[1].trim() : term.replace(/^!\s*/, ""),
        guard: terms.length > 1 ? terms.slice(0, -1).join(" && ") : "1" };
    });
    const id = checks.length;
    const feedback = body.match(/\$display\s*\("([^"]*)"/)?.[1] ?? "Observation differs";
    // Watchdogs constrain progress, not a hidden functional value. Keep their
    // existing bound and termination rather than converting a timeout to success.
    const watchdog = language === "bsv" && /^(?:cycle|step)\s*>/.test(condition);
    const check = { id, condition, fields, feedback, watchdog };
    checks.push(check);
    output += text.slice(from, match.index);
    output += watchdog ? `if (${condition}) begin $display("O1 ABORT ${id}"); $finish(1); end` :
      language === "bsv" ?
        `$display("O1 ${id} ${fields.map(() => "%b").join(",")}", ${fields.map((f) => `pack(${f.expression})`).join(", ")});` :
        `__OBSERVATION_${id}__;`;
    from = end;
    // An assertion's else branch is the continuation, not conditional on a
    // correct answer. Preserve it after the unconditional observation.
    const otherwise = text.slice(from).match(/^\s*else\s+/);
    if (otherwise) from += otherwise[0].length;
    statements.lastIndex = from;
  }
  output += text.slice(from);
  assert.ok(checks.length, "No checks extracted");
  output = output.replace(/\$display\("PRACTICE_PASS"\)/g, '$display("O1 END")');
  assert.ok(!/PRACTICE_PASS|\$finish\s*\(\s*1\s*\)/.test(output.replace(/if \((?:cycle|step) >[^}]+?\$finish\(1\); end/g, "")),
    "Unconverted failure path");
  return { source: output, checks };
}

// These are oracle-only variables in the existing handwritten Verilog corpus.
// A new checker must explicitly classify its private model rather than quietly
// distributing a reference implementation with the observation program.
const PRIVATE_VARIABLES = {
  "basic-syntax/byte-merge": ["expected"],
  "basic-syntax/select-op": ["want"],
  "module/fifo-flags": ["qa", "qb", "ha", "hb", "ca", "cb", "in_a", "out_a", "in_b", "out_b"],
  "state-machines/rise-fsm-repair": ["prev_model"],
  "state-machines/two-ones": ["run_model"],
  "testbench/clear-enable-counter": ["model"],
  "waveform/delay-line": ["s1_model", "dout_model"],
  "waveform/rise-pulse": ["prev_model", "pulse_model"],
};

export function verilogObserver(transformed, id, privateMasks = false) {
  let source = transformed.source;
  for (const check of transformed.checks) {
    const expressions = check.fields.map((f) => f.expression);
    const display = `$display("O1 ${check.id} ${expressions.map(() => "%b").join(",")}", ${expressions.join(", ")});`;
    const mask = `$display("M1 ${check.id} ${expressions.map(() => "%b").join(",")}", ${check.fields.map((f) => `!(!(${f.guard}))`).join(", ")});`;
    source = source.replace(`__OBSERVATION_${check.id}__;`, privateMasks ? `${display}\n${mask}` : display);
  }
  if (privateMasks) return source;
  source = source.replace(/\bfunction\b[\s\S]*?\bendfunction\b/g, "");
  if (id === "testbench/decade-counter" || id === "testbench/reset-priority") {
    source = source.replace(/task expect_count\(input \[3:0\] want\)/, "task expect_count");
    source = source.replace(/\bexpect_count\([^;]*\);/g, "expect_count;");
  }
  const dead = PRIVATE_VARIABLES[id] ?? [];
  source = source.replace(/\b(reg|integer)\s+(\[[^\]]+\]\s*)?([^;]*);/g, (whole, type, width, names) => {
    const live = names.split(",").filter((name) => !dead.includes(name.trim().match(/^\w+/)?.[0]));
    return live.length ? `${type} ${width ?? ""}${live.join(",")};` : "";
  });
  for (const name of dead) {
    source = source.replace(new RegExp(`\\b${name}(?:\\s*\\[[^\\]]+\\])?\\s*=\\s*[^;]*;`, "g"), ";");
  }
  // Remove empty control flow bottom-up; surviving stimulus and clock edges
  // retain their original order and delays.
  let previous;
  do {
    previous = source;
    source = source.replace(/\bbegin\s*(?:;\s*)*\bend\b/g, ";")
      .replace(/\bif\s*\([^;]*?\)\s*;\s*else\s*;/g, ";")
      .replace(/\bif\s*\([^;]*?\)\s*;(?!\s*else\b)/g, ";");
  } while (source !== previous);
  for (const name of dead) assert.ok(!new RegExp(`\\b${name}\\b`).test(source), `Oracle variable remains: ${id}/${name}`);
  assert.ok(!/\bexpected\b/.test(source), `Oracle function remains: ${id}`);
  return `// Generated by scripts/practice-observation/generate.mjs. Do not edit.\n${source.trim()}\n`;
}

export function parseObservations(stdout) {
  const lines = stdout.split(/\r?\n/);
  assert.equal(lines.filter((line) => line === "O1 END").length, 1, `Missing completion:\n${stdout.slice(-1000)}`);
  assert.ok(!lines.some((line) => line.startsWith("O1 ABORT")));
  return lines.filter((line) => /^O1 \d+ /.test(line)).map((line) => {
    const [, id, values] = line.split(" ");
    assert.match(values, /^[01xz]+(?:,[01xz]+)*$/);
    return { id: Number(id), values: values.split(",") };
  });
}
