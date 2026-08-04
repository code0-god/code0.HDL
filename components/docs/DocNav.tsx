"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LANGUAGES = [
  { slug: "verilog", label: "Verilog" },
  { slug: "bsv", label: "BSV" },
  { slug: "chisel", label: "Chisel" },
];

const TOPICS = [
  { slug: "basic-syntax", label: "Basic syntax" },
  { slug: "module", label: "Module" },
  { slug: "testbench", label: "Testbench" },
  { slug: "waveform", label: "Waveform" },
];

/**
 * Every entry is a next/link, which matters more than it looks: a client
 * navigation re-renders the page under the terminal while leaving it mounted,
 * so an example edited on one doc is still there on the next. A plain anchor
 * would reload the document and throw that away.
 */
export default function DocNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Documentation" className="text-sm">
      <ul className="space-y-6">
        {LANGUAGES.map((language) => (
          <li key={language.slug}>
            <h2 className="mb-2 font-mono text-[11px] uppercase tracking-wider text-slate-500">
              {language.label}
            </h2>
            <ul className="space-y-px">
              {TOPICS.map((topic) => {
                const href = `/docs/${language.slug}/${topic.slug}`;
                const current = pathname === href;
                return (
                  <li key={topic.slug}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={`block rounded-md px-2.5 py-1.5 transition-colors ${
                        current
                          ? "bg-slate-800/70 font-medium text-[#00ADB5]"
                          : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-100"
                      }`}
                    >
                      {topic.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
