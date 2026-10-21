import RunExample from "@/components/lab/RunExample";
import type { LabLoad } from "@/components/lab/LabPanel";
import type { DocExample } from "@/lib/docs";
import type { Locale } from "@/lib/i18n";
import { SYNTAX, MONO } from "@/lib/syntax";
import { grammarFor, highlight } from "@/lib/highlight";


/**
 * Renders one file of a chapter's runnable example. The file lives on disk once
 * and every translation of the prose points at that same copy, so a reader in
 * either language runs the code CI runs. `data-wide` lets the chapter layout
 * give the code the whole column while the prose keeps its reading measure.
 */
export default async function Example({
  file,
  example,
  load,
  label,
  locale,
  anchorId,
}: {
  file: string;
  example: DocExample;
  load: LabLoad;
  label: string;
  locale: Locale;
  anchorId?: string;
}) {
  const source = example.files.find((f) => f.name === file);

  if (!source) {
    return (
      <p className="not-prose my-6 rounded-lg border border-red-300/70 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
        {locale === "ko" ? (
          <>이 예제에 <code>{file}</code> 파일이 없습니다. example.yaml의 파일 목록을 확인하세요.</>
        ) : (
          <>This example has no file named <code>{file}</code>. Check the file list in example.yaml.</>
        )}
      </p>
    );
  }

  const code = source.content.replace(/\n$/, "");
  const grammar = grammarFor(file.split(".").pop());
  const html = grammar ? await highlight(code, grammar) : null;

  return (
    <figure
      id={file === example.files[0]?.name ? anchorId ?? `example-${example.id}` : undefined}
      data-wide
      className="not-prose my-6 scroll-mt-20 overflow-hidden rounded-lg border border-slate-800/60"
      style={{ background: SYNTAX.bg }}
    >
      <figcaption className="flex items-center gap-3 border-b border-slate-800/60 px-4 py-2">
        <span className="font-mono text-xs text-slate-400">{file}</span>
        <span className="ml-auto">
          <RunExample load={load} label={label} />
        </span>
      </figcaption>
      {/* A file with no grammar — a shell script the toolchain needs, say —
          still gets the surface; it is simply not coloured. */}
      <div
        className="overflow-x-auto px-4 py-3 [&_pre]:bg-transparent"
        style={{ fontFamily: MONO, fontSize: "13px", lineHeight: 1.5 }}
        {...(html
          ? { dangerouslySetInnerHTML: { __html: html } }
          : { children: <pre style={{ color: SYNTAX.fg }}>{code}</pre> })}
      />
    </figure>
  );
}
