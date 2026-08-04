import Link from 'next/link'

const languages = ['verilog', 'bsv', 'chisel']
const topics = ['basic-syntax', 'module', 'testbench', 'waveform']

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <div className="mb-12">
        <h2 className="text-3xl font-bold mb-4">HDL Documentation</h2>
        <p className="text-lg text-slate-600 dark:text-slate-400 mb-8">
          Choose a language and topic to explore HDL syntax with live, executable examples.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {languages.map((language) => (
          <div key={language} className="border border-slate-200 dark:border-slate-700 rounded-lg p-6">
            <h3 className="text-xl font-bold mb-4 capitalize">{language}</h3>
            <ul className="space-y-2">
              {topics.map((topic) => (
                <li key={topic}>
                  <Link
                    href={`/docs/${language}/${topic}`}
                    className="text-blue-600 dark:text-blue-400 hover:underline"
                  >
                    {topic.replace(/-/g, ' ')}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
