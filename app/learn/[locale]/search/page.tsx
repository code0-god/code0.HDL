import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/chrome/SiteFooter";
import { LEARN_COPY } from "@/components/learn/copy";
import { LOCALES, asLocale } from "@/lib/i18n";
import { buildSearchIndex, searchAliases } from "@/lib/search";
import { localeAlternates } from "@/lib/seo";
import Search from "./Search";

interface SearchPageProps {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: SearchPageProps): Promise<Metadata> {
  const known = asLocale((await params).locale);
  if (!known) return {};
  const copy = LEARN_COPY[known];
  return {
    title: copy.searchTitle,
    description: copy.searchLead,
    alternates: localeAlternates((l) => `/learn/${l}/search`, known),
    robots: { index: true, follow: true },
  };
}

export default async function SearchPage({ params }: SearchPageProps) {
  const locale = asLocale((await params).locale);
  if (!locale) notFound();
  return (
    <>
      <Suspense fallback={null}>
        <Search locale={locale} index={buildSearchIndex(locale)} aliases={searchAliases()} />
      </Suspense>
      <SiteFooter locale={locale} />
    </>
  );
}
