import { notFound } from 'next/navigation'
import StaticRedirect from '@/components/StaticRedirect'
import { LANGUAGES, LOCALES, asLanguage, asLocale } from '@/lib/i18n'
import { courses } from '@/lib/learn'

/** The old course overview address. The course page under /learn is the one overview. */
export function generateStaticParams() {
  return LOCALES.flatMap((locale) => LANGUAGES.map((language) => ({ locale, language })))
}

export default async function DocsCourseRedirect({ params }: { params: Promise<{ locale: string; language: string }> }) {
  const { locale, language } = await params
  const known = asLocale(locale)
  const hdl = asLanguage(language)
  if (!known || !hdl || !courses().includes(hdl)) notFound()
  return <StaticRedirect to={`/learn/${known}/${hdl}`} />
}
