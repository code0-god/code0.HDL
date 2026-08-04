import Link from 'next/link'
import { topicsFor } from '@/lib/docs'
import { DEFAULT_LOCALE, LANGUAGES, LANGUAGE_LABEL, topicLabel } from '@/lib/i18n'


export default function Home() {
  // Read off disk, so a BSV chapter shows up here the moment it exists.
  const shelves = LANGUAGES.map((language) => ({
    language,
    topics: topicsFor(language),
  })).filter((shelf) => shelf.topics.length > 0)

  return (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <div className="mb-14 max-w-2xl">
        <h2 className="mb-4 text-3xl font-bold tracking-tight">HDL syntax you can run</h2>
        <p className="text-lg text-slate-600 dark:text-slate-400">
          Verilog, Bluespec SystemVerilog and Chisel, with every example executing in a
          sandbox on the page you read it on — output and waveform included.
        </p>
      </div>

      <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
        {shelves.map(({ language, topics }) => (
          <section key={language}>
            <h3 className="mb-3 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              {LANGUAGE_LABEL[language]}
            </h3>
            <ul className="space-y-px">
              {topics.map((topic) => (
                <li key={topic}>
                  <Link
                    href={`/docs/${DEFAULT_LOCALE}/${language}/${topic}`}
                    className="block rounded-md px-2.5 py-1.5 text-slate-400 transition-colors hover:bg-slate-800/40 hover:text-slate-100"
                  >
                    {topicLabel(topic)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  )
}
