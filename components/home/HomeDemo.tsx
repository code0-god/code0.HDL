import { readHomeDemo } from "@/lib/home";
import { grammarFor, highlight } from "@/lib/highlight";
import { LANGUAGE_LABEL, type Locale, type Language } from "@/lib/i18n";
import HomeDemoClient, { type DemoTab } from "./HomeDemoClient";

/**
 * The home page's working window, prepared on the server.
 *
 * Nothing here calls the sandbox. The code arrives already highlighted, and the
 * terminal and waveform arrive holding what these three programs printed the
 * last time `scripts/generate-home-preview.mjs` ran. A visitor sees a finished
 * run before the first click, and the execution API is spent only by someone
 * who presses Run.
 */
function stripLineBreaks(html: string): string {
  return html.replace(/<\/span>\n<span class="line">/g, '</span><span class="line">');
}

export default async function HomeDemo({ locale }: { locale: Locale }) {
  const languages = await Promise.all(
    readHomeDemo().map(async (language): Promise<DemoTab> => {
      const source = language.files.find((f) => f.name === language.editable);
      const code = (source?.content ?? "").replace(/\n$/, "");
      const grammar = grammarFor(language.editable.split(".").pop());

      return {
        id: language.id,
        label: LANGUAGE_LABEL[language.id as Language] ?? language.id,
        editable: language.editable,
        command: language.command,
        files: language.files,
        signals: language.signals,
        code,
        // Server-rendered Shiki, the same surface the chapters use, so the
        // first paint is the real thing rather than a placeholder that the
        // editor replaces a moment later.
        //
        // Shiki separates its line spans with a newline, which inside a <pre>
        // is a line of its own. Harmless while the spans were inline; with the
        // gutter they are blocks, and every line came out double spaced.
        html: grammar ? stripLineBreaks(await highlight(code, grammar)) : null,
        stdout: language.stdout,
        vcd: language.vcd,
      };
    })
  );

  return <HomeDemoClient locale={locale} languages={languages} />;
}
