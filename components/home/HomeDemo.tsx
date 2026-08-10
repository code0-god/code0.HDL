import { readHomeDemo } from "@/lib/home";
import { grammarFor, highlight } from "@/lib/highlight";
import { LANGUAGE_LABEL, type Locale } from "@/lib/i18n";
import HomeDemoClient, { type HomeDemoData } from "./HomeDemoClient";

/**
 * The home page's working window, prepared on the server.
 *
 * Nothing here calls the sandbox. The BSV code arrives already highlighted,
 * with the Counter result recorded by `scripts/generate-home-preview.mjs`.
 * The execution API is spent only by someone who presses Run.
 */
function stripLineBreaks(html: string): string {
  return html.replace(/<\/span>\n<span class="line">/g, '</span><span class="line">');
}

export default async function HomeDemo({ locale }: { locale: Locale }) {
  const language = readHomeDemo().find((candidate) => candidate.id === "bsv");
  if (!language) throw new Error("BSV home demo is missing");

  const source = language.files.find((file) => file.name === language.editable);
  const code = (source?.content ?? "").replace(/\n$/, "");
  const grammar = grammarFor(language.editable.split(".").pop());
  const demo: HomeDemoData = {
    id: language.id,
    label: LANGUAGE_LABEL.bsv,
    editable: language.editable,
    command: language.command,
    files: language.files,
    signals: language.signals,
    code,
    html: grammar ? stripLineBreaks(await highlight(code, grammar)) : null,
    stdout: language.stdout,
    vcd: language.vcd,
  };

  return <HomeDemoClient locale={locale} demo={demo} />;
}
