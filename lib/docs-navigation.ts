import type { Locale } from "./i18n";

export type ChapterNavigationLink = Readonly<{
  slug: string;
  href: string;
}>;

export type ChapterNavigation = Readonly<{
  position: number;
  previous?: ChapterNavigationLink;
  next?: ChapterNavigationLink;
}>;

type ChapterNavigationRequest = Readonly<{
  locale: Locale;
  language: string;
  currentTopic: string;
  topics: readonly string[];
}>;

export function chapterNavigation({
  locale,
  language,
  currentTopic,
  topics,
}: ChapterNavigationRequest): ChapterNavigation | null {
  const position = topics.indexOf(currentTopic);
  if (position < 0) return null;

  const linkFor = (slug: string): ChapterNavigationLink => ({
    slug,
    href: `/docs/${locale}/${language}/${slug}`,
  });
  const previous = topics[position - 1];
  const next = topics[position + 1];

  return {
    position,
    ...(previous === undefined ? {} : { previous: linkFor(previous) }),
    ...(next === undefined ? {} : { next: linkFor(next) }),
  };
}
