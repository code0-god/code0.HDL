import { notFound } from 'next/navigation'
import StaticRedirect from '@/components/StaticRedirect'
import { LOCALES, asLocale } from '@/lib/i18n'

/** The old Learn chooser address. The textbook lives under /learn. */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }))
}

export default async function DocsChooserRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const known = asLocale((await params).locale)
  if (!known) notFound()
  return <StaticRedirect to={`/learn/${known}`} />
}
