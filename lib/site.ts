import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { parseFrontmatter, type PageMetadata } from "@/lib/content";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";
import type { SitePage } from "@/lib/i18n-pages";

/**
 * The operational pages — about, licences, privacy, terms. Loaded the way the
 * chapters are: MDX on disk, one file per locale, English standing in when a
 * translation is missing, so a half-translated site stays readable rather than
 * going blank.
 *
 * Server only. `fs` here is the reason lib/i18n.ts holds the page list instead.
 */
const SITE_DIR = join(process.cwd(), "content", "site");

export interface SiteDoc {
  meta: PageMetadata;
  source: string;
  /** The locale actually rendered, which is not always the one requested. */
  locale: Locale;
  fellBack: boolean;
}

export function readSitePage(page: SitePage, locale: Locale): SiteDoc {
  const wanted = join(SITE_DIR, `${page}.${locale}.mdx`);
  const fellBack = !existsSync(wanted);
  const path = fellBack ? join(SITE_DIR, `${page}.${DEFAULT_LOCALE}.mdx`) : wanted;

  const source = readFileSync(path, "utf-8");
  const meta = parseFrontmatter(source, path);

  return {
    meta: { ...meta, title: meta.title ?? page },
    source,
    locale: fellBack ? DEFAULT_LOCALE : locale,
    fellBack,
  };
}
