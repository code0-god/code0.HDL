import { readHomeDemo } from "@/lib/home";
import { grammarFor, highlight } from "@/lib/highlight";
import { LANGUAGES, LANGUAGE_LABEL, asLanguage, type Language, type Locale } from "@/lib/i18n";
import HomeDemoClient, { type HomeDemoData } from "./HomeDemoClient";

/**
 * The home page's working window, prepared on the server.
 *
 * Nothing here calls the sandbox. Each language's Counter arrives already
 * highlighted, with the result recorded by `scripts/generate-home-preview.mjs`.
 * The execution API is spent only by someone who presses Run.
 */
function stripLineBreaks(html: string): string {
  return html.replace(/<\/span>\n<span class="line">/g, '</span><span class="line">');
}

export default async function HomeDemo({ locale, initial }: { locale: Locale; initial: Language | null }) {
  const recorded = readHomeDemo();
  const demos: HomeDemoData[] = await Promise.all(
    LANGUAGES.map(async (id) => {
      const language = recorded.find((candidate) => asLanguage(candidate.id) === id);
      if (!language) throw new Error(`${id} home demo is missing`);
      const source = language.files.find((file) => file.name === language.editable);
      const code = (source?.content ?? "").replace(/\n$/, "");
      const grammar = grammarFor(language.editable.split(".").pop());
      return {
        id,
        label: LANGUAGE_LABEL[id],
        editable: language.editable,
        command: language.command,
        files: language.files,
        signals: language.signals,
        code,
        html: grammar ? stripLineBreaks(await highlight(code, grammar)) : null,
        stdout: language.stdout,
        vcd: language.vcd,
      };
    })
  );

  return <HomeDemoClient locale={locale} demos={demos} initial={initial} />;
}
